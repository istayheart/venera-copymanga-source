const fs = require("node:fs")
const path = require("node:path")
const crypto = require("node:crypto")
const vm = require("node:vm")
const { parseHTML } = require("linkedom")
const { test } = require("node:test")
const assert = require("node:assert/strict")

const script = fs.readFileSync(path.join(__dirname, "../mangacopy_web.js"), "utf8")
const index = require("../index.json")[0]

class Element {
    constructor(node) { this.node = node }
    get attributes() {
        return Object.fromEntries(Array.from(this.node.attributes, a => [a.name, a.value]))
    }
    get text() { return this.node.textContent }
    querySelector(query) {
        const node = this.node.querySelector(query)
        return node ? new Element(node) : null
    }
    querySelectorAll(query) {
        return Array.from(this.node.querySelectorAll(query), node => new Element(node))
    }
}

class HtmlDocument extends Element {
    constructor(html) { super(parseHTML(html).document) }
    getElementById(id) { return this.querySelector("#" + id) }
    dispose() { this.node = null }
}

function createSource(get) {
    const context = vm.createContext({
        Network: { get }, HtmlDocument,
        ComicSource: class {},
        Comic: class { constructor(fields) { Object.assign(this, fields) } },
        Convert: {
            encodeUtf8: text => Buffer.from(text),
            decodeUtf8: bytes => bytes.toString(),
            decryptAesCbc(bytes, key, iv) {
                const aes = crypto.createDecipheriv("aes-128-cbc", key, iv)
                aes.setAutoPadding(false)
                return Buffer.concat([aes.update(new Uint8Array(bytes)), aes.final()])
            }
        }
    }, { codeGeneration: { strings: false, wasm: false } })
    const className = script.match(/^class (\w+) extends ComicSource/m)[1]
    return vm.runInContext("(() => {" + script + "\nreturn new " + className + "()})()", context)
}

const fixture = String.raw`<div total="101" list="[{&#x27;path_word&#x27;: &#x27;sample&#x27;, 'name': &quot;O'Brien &amp; Co&quot;, 'author': [{'name':'A\'s &quot;True&quot;'}], 'cover':'https://example.com/1.jpg', 'brief':None, 'status':0}]" class="row exemptComic-box"></div>`

test("index and script agree, and option keys survive Venera's first-hyphen split", () => {
    const source = createSource()
    assert.equal(source.key, "mangacopy")
    for (const key of ["name", "key", "version"]) assert.equal(index[key], source[key])
    assert.equal(path.basename(index.url), "mangacopy_web.js")
    const ranking = source.categoryComics.ranking
    assert.equal(ranking.options.length, 8)
    for (const group of [...source.categoryComics.optionList, ranking, ...source.search.optionList]) {
        const keys = group.options.map(s => s.split("-")[0])
        assert.ok(keys.every(Boolean))
        assert.equal(new Set(keys).size, keys.length)
    }
    for (const part of source.category.parts) assert.equal(part.categories.length, part.categoryParams.length)
})

test("Latest and filtered Romance return comics and page counts", async () => {
    const requests = []
    const s = createSource(url => {
        requests.push(new URL(url))
        return { status: 200, body: fixture }
    })
    const { comics, maxPage } = await s.explore[0].load(1)
    assert.equal(maxPage, 3)
    assert.equal(comics[0].title, "O'Brien & Co")
    assert.equal(comics[0].subtitle, "A's \"True\"")
    assert.equal(requests[0].searchParams.has("theme"), false)
    const filtered = await s.categoryComics.load("爱情", "aiqing", ["popular", "0", "1"], 2)
    assert.equal(filtered.comics[0].id, "sample")
    assert.deepEqual(Object.fromEntries(requests[1].searchParams), {
        ordering: "-popular", theme: "aiqing", region: "0", status: "1", offset: "50", limit: "50"
    })
})

test("empty filters, malformed pages and executable text are distinct", () => {
    const s = createSource()
    assert.equal(s.parseComicsHtmlPage('<div class="exemptComic-box" total="0" list="[]"></div>').comics.length, 0)
    assert.throws(() => s.parseComicsHtmlPage("<html></html>"), /未找到漫画列表/)
    assert.throws(() => s.parseHtmlListAttribute("[{x:run()}]"), /无法解析/)
    assert.equal(s.parseHtmlListAttribute('[{"name":"True \\"ok\\""}]')[0].name, 'True "ok"')
})

test("search uses the same-site route from the public search page", async () => {
    const requests = []
    const s = createSource(url => {
        requests.push(new URL(url))
        return { status: 200, body: requests.length === 1
            ? "const countApi = '/api/kb/web/searchcl/comics';"
            : '{"code":200,"results":{"list":[],"total":0}}' }
    })
    await s.search.load("A&B", ['"author"'], 2)
    await s.search.load("B", [], 1)
    assert.equal(requests.length, 3)
    assert.equal(requests[1].searchParams.get("q"), "A&B")
    assert.equal(requests[1].searchParams.get("q_type"), "author")
    assert.equal(requests[1].searchParams.get("offset"), "12")
    assert.equal(requests[1].pathname, "/api/kb/web/searchcl/comics")
})

test("details link back to themes and authors", () => {
    const s = createSource()
    const doc = new HtmlDocument('<div class="comicParticulars-title"><h6>Example</h6>' +
        '<a href="/author/test/comics">A</a><div class="comicParticulars-tag">' +
        '<a href="/comics?theme=maoxian">#冒險</a></div></div>')
    const info = s.parseDetails(doc)
    assert.equal(info.tags["题材"][0], "冒险")
    assert.equal(s.comic.onClickTag("题材", "冒险").param, "maoxian")
    assert.equal(s.comic.onClickTag("作者", "A").param, "author:test")
    assert.equal(s.comic.link.linkToId("https://www.copy4000.com/comic/sample?from=a"), "sample")
})

const uuid = "12345678-abcd-1234-aaaa-123456789012"
const detail = '<div class="comicParticulars-title"><h6>Sample</h6></div>' +
    `<a class="btn collect" onclick="collect('${uuid}')"></a><script>var ccz = "sample"</script>`

test("comments use the detail UUID, load on demand and paginate replies separately", async () => {
    const requests = []
    const s = createSource(url => {
        requests.push(new URL(url))
        if (url.endsWith("/comic/sample")) return { status: 200, body: detail }
        const reply = url.includes("reply_id=")
        const item = { id: 7, count: "2", user_name: "甲", parent_user_name: "乙",
            comment: 'A <img src="invalid">', create_at: "2026-02-01", user_avatar: "https://example.org/a" }
        const results = { list: [item], total: reply ? 2 : 40 }
        return { status: 200, body: JSON.stringify({ code: 200, results }) }
    })
    s.loadChapterData = async () => ({ groups: { main: { chapters: [{ id: "1", name: "One" }] } } })
    const info = await s.comic.loadInfo("sample")
    assert.equal(info.subId, uuid)
    assert.equal(requests.length, 1)
    const page = await s.comic.loadComments("sample", info.subId, 2, null)
    assert.equal(page.maxPage, 2)
    assert.equal(requests[1].pathname, "/api/v3/comments")
    assert.deepEqual(Object.fromEntries(requests[1].searchParams), { comic_id: uuid, limit: "20", offset: "20" })
    const comment = page.comments[0]
    assert.equal(comment.id, "7")
    assert.equal(comment.replyCount, 2)
    assert.equal(comment.userName, "甲")
    assert.equal(comment.time, "2026-02-01")
    assert.equal(comment.avatar, "https://example.org/a")
    assert.doesNotMatch(comment.content, /<img/)
    const replies = await s.comic.loadComments("sample", info.subId, 1, comment.id)
    assert.deepEqual(Object.fromEntries(requests[2].searchParams), {
        comic_id: uuid, limit: "20", offset: "0", reply_id: "7", _update: "true"
    })
    assert.equal(replies.comments[0].userName, "甲 回复 乙")
    assert.equal(replies.comments[0].replyCount, null)
    assert.equal(replies.maxPage, 1)
})

test("cached slugs are resolved before requesting comments; no UUID does not break details", async () => {
    const requests = []
    const s = createSource(url => {
        requests.push(new URL(url))
        if (url.endsWith("/comic/old")) return { status: 200, body: detail }
        if (url.endsWith("/comic/missing")) return { status: 200, body: detail.replace(uuid, "") }
        return { status: 200, body: '{"results":{"list":[],"total":0}}' }
    })
    const empty = await s.comic.loadComments("old", "old", 1)
    assert.equal(requests[1].searchParams.get("comic_id"), uuid)
    assert.equal(empty.comments.length, 0)
    assert.equal(empty.maxPage, 1)
    s.loadChapterData = async () => ({ groups: { main: { chapters: [{ id: "1", name: "One" }] } } })
    const info = await s.comic.loadInfo("missing")
    assert.equal(info.chapters.get("1"), "One")
    await assert.rejects(s.comic.loadComments("missing", info.subId, 1), /作品编号/)
    assert.equal(requests.length, 3)
})

test("chapter comments have no reply action and invalid responses are not empty pages", async () => {
    const s = createSource(url => {
        const request = new URL(url)
        assert.equal(request.pathname, "/api/v3/roasts")
        assert.deepEqual(Object.fromEntries(request.searchParams), { chapter_id: uuid, limit: "20", offset: "0" })
        return { status: 200, body: '{"results":{"list":[{"comment":"hello","id":5,"count":3}],"total":1}}' }
    })
    const chapter = await s.comic.loadChapterComments("sample", uuid, 1, null)
    assert.equal(chapter.comments[0].content, "hello")
    assert.equal(chapter.comments[0].id, null)
    assert.equal(chapter.comments[0].replyCount, null)
    await assert.rejects(s.comic.loadChapterComments("sample", null, 1), /章节编号/)
    const broken = createSource(() => ({ status: 200, body: '{"results":{}}' }))
    await assert.rejects(broken.comic.loadComments("sample", uuid, 1), /评论数据格式/)
})

function liveSource() {
    return createSource(async (url, headers) => {
        const response = await fetch(url, { headers, signal: AbortSignal.timeout(16000) })
        return { status: response.status, body: await response.text() }
    })
}

test("live public comments, replies and chapter comments", { skip: !process.env.LIVE, timeout: 110000 }, async () => {
    const s = liveSource()
    const id = "naoodngxueshenghui"
    const { subId, chapters } = await s.comic.loadInfo(id)
    assert.ok(subId && subId !== id)
    const first = await s.comic.loadComments(id, subId, 1)
    const second = await s.comic.loadComments(id, subId, 2)
    assert.ok(first.maxPage > 1 && first.comments.length && second.comments.length)
    assert.notDeepEqual(first.comments[0], second.comments[0])
    const parent = [...first.comments, ...second.comments].find(c => c.replyCount > 0)
    assert.ok(parent?.id)
    const replies = await s.comic.loadComments(id, subId, 1, parent.id)
    assert.ok(replies.comments.some(c => c.content && c.userName))
    const group = chapters.values().next().value
    const ep = (typeof group === "string" ? chapters : group).keys().next().value
    const chapter = await s.comic.loadChapterComments(id, ep, 1)
    assert.ok(chapter.comments.some(c => c.content && c.userName))
    console.log("Comments", first.comments.length, second.comments.length, "replies", replies.comments.length,
        "chapter comments", chapter.comments.length)
})

test("live public web flow", { skip: !process.env.LIVE, timeout: 120000 }, async () => {
    const s = liveSource()
    function check(label, page) {
        assert.ok(page.comics.length, label)
        assert.ok(page.comics.every(item => item.id && item.title && item.cover), label)
        console.log(label, page.comics.length, page.maxPage, page.comics[0].title)
    }
    check("Latest", await s.explore[0].load(1))
    const first = await s.categoryComics.load("爱情", "aiqing", [], 1)
    check("Romance", first)
    const second = await s.categoryComics.load("爱情", "aiqing", [], 2)
    check("Romance 2", second)
    assert.notEqual(first.comics[0].id, second.comics[0].id)
    check("Adventure", await s.categoryComics.load("冒险", "maoxian", ["popular", "0", "1"], 1))
    check("Ranking", await s.explore[1].load(1))
    check("Female total", await s.categoryComics.ranking.load("female_total", 1))
    check("Search", await s.search.load("火影", ["all"], 1))
    const id = "qishidedashenguan"
    const info = await s.comic.loadInfo(id)
    console.log(info.title, info.updateTime, info.tags, info.chapters.size)
    assert.ok(info.updateTime && info.tags["状态"]?.length)
    const target = s.comic.onClickTag("作者", info.tags["作者"][0])
    check("Author", await s.categoryComics.load(target.keyword, target.param, [], 1))
    const [ep, title] = info.chapters.entries().next().value
    const { images } = await s.comic.loadEp(id, ep)
    console.log(title, images.length)
    for (const url of [info.cover, images[0]]) {
        const res = await fetch(url, { ...s.comic.onImageLoad(url), signal: AbortSignal.timeout(16000) })
        assert.ok(res.ok)
        // The CDN also sends images as binary/octet-stream.
        const bytes = Buffer.from(await res.arrayBuffer())
        assert.match(bytes.subarray(0, 12).toString("hex"), /^(ffd8ff|89504e470d0a1a0a|52494646........57454250|47494638)/)
        console.log(res.headers.get("content-type"), bytes.length, bytes.subarray(0, 4).toString("hex"))
    }
})
