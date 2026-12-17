class MangaCopy extends ComicSource {
    name = "MangaCopy"
    key = "mangacopy"
    version = "2.2.0"
    minAppVersion = "1.6.0"
    url = "https://cdn.jsdelivr.net/gh/istayheart/venera-copymanga-source@main/mangacopy_web.js"

    baseUrl = "https://www.copy4000.com"
    missingCover = "https://s3.mangafunb.fun/static/websitefree/jpg/loading.jpg"
    pageLimit = 50
    imageHeaders = { Referer: this.baseUrl + "/" }
    headers = {
        ...this.imageHeaders,
        Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
        "cache-time": "no"
    }

    // Venera stores the original explore titles as identifiers.
    translation = {
        zh: { Latest: "MangaCopy 最新", Ranking: "MangaCopy 排行" }
    }

    static themes = {
        "全部": "", "爱情": "aiqing", "欢乐向": "huanlexiang", "冒险": "maoxian",
        "奇幻": "qihuan", "百合": "baihe", "校园": "xiaoyuan", "科幻": "kehuan",
        "东方": "dongfang", "耽美": "danmei", "格斗": "gedou", "TL": "teenslove",
        "生活": "shenghuo", "轻小说": "qingxiaoshuo", "其他": "qita", "悬疑": "xuanyi",
        "萌系": "mengxi", "神鬼": "shengui", "职场": "zhichang", "治愈": "zhiyu",
        "节操": "jiecao", "四格": "sige", "搞笑": "gaoxiao", "长条": "changtiao",
        "竞技": "jingji", "魔幻": "mohuan", "舰娘": "jianniang", "伪娘": "weiniang",
        "热血": "rexue", "惊悚": "jingsong", "美食": "meishi", "性转换": "xingzhuanhuan",
        "励志": "lizhi", "后宫": "hougong", "音乐舞蹈": "yinyuewudao", "侦探": "zhentan",
        "彩色": "COLOR", "AA": "aa", "异世界": "yishijie", "历史": "lishi",
        "穿越": "chuanyue", "机战": "jizhan", "战争": "zhanzheng", "都市": "dushi",
        "重生": "chongsheng", "恐怖": "kongbu", "生存": "shengcun", "武侠": "wuxia",
        "宅系": "zhaixi", "转生": "zhuansheng", "FATE": "fate", "无修正": "Uncensored",
        "仙侠": "xianxia", "LoveLive": "loveLive", "杂志附赠写真集": "zazhifuzengxiezhenji"
    }

    static events = [108,107,106,105,104,103,102,101,100,99,98,97,96,95]

    explore = [
        {
            title: "Latest",
            type: "multiPageComicList",
            load: page => this.loadComicsPage("", [], page)
        },
        {
            title: "Ranking",
            type: "multiPageComicList",
            load: page => this.loadRankingPage("male_day", page)
        }
    ]

    category = {
        title: "MangaCopy",
        enableRankingPage: true,
        parts: [
            {
                name: "主题", type: "fixed", itemType: "category",
                categories: Object.keys(MangaCopy.themes),
                categoryParams: Object.values(MangaCopy.themes)
            },
            {
                name: "展会", type: "fixed", itemType: "category",
                categories: MangaCopy.events.map(n => "C" + n),
                categoryParams: MangaCopy.events.map(n => n === 98 ? "C98" : "comiket" + n)
            }
        ]
    }

    categoryComics = {
        load: (category, param, options, page) => {
            if (param && param.startsWith("author:")) {
                return this.loadAuthorPage(param.slice(7), page)
            }
            return this.loadComicsPage(param || MangaCopy.themes[category] || "", options || [], page)
        },
        optionList: [
            { options: ["updated-最近更新", "popular-最热", "oldest-最早更新", "least-热度升序"], notShowWhen: ["作者作品"] },
            { options: ["all-全部地区", "0-日漫", "1-韩漫", "2-美漫"], notShowWhen: ["作者作品"] },
            { options: ["all-全部状态", "0-连载中", "1-已完结", "2-短篇"], notShowWhen: ["作者作品"] }
        ],
        ranking: {
            // Venera splits each option at the first hyphen.
            options: [
                "male_day-男频日榜", "male_week-男频周榜", "male_month-男频月榜", "male_total-男频总榜",
                "female_day-女频日榜", "female_week-女频周榜", "female_month-女频月榜", "female_total-女频总榜"
            ],
            load: (option, page) => this.loadRankingPage(option, page)
        }
    }

    search = {
        optionList: [{
            type: "select", label: "搜索范围",
            options: ["all-全部", "name-标题", "author-作者", "local-汉化组"]
        }],
        load: async (keyword, options, page) => {
            const query = String(keyword).trim()
            if (!query) return { comics: [], maxPage: 1 }
            const type = String(options?.[0] || "").replace(/^"|"$/g, "")
            const qType = ["name", "author", "local"].includes(type) ? type : ""
            const limit = 12
            const path = await this.searchPath()
            const url = this.baseUrl + path + "?offset=" + (page - 1) * limit +
                "&platform=2&limit=" + limit + "&q=" + encodeURIComponent(query) + "&q_type=" + qType
            const { results } = await this.getJson(url)
            if (!Array.isArray(results?.list)) throw "搜索结果格式已变化，请更新 MangaCopy"
            return {
                comics: this.parseComicObjects(results.list),
                maxPage: this.maxPage(results.total, results.limit || limit)
            }
        }
    }

    // The website occasionally renames its public search route. Use only a same-site path.
    async searchPath() {
        if (!this.searchRoute) {
            const html = await this.getText(this.baseUrl + "/search")
            this.searchRoute = this.firstMatch(html, /\bcountApi\s*=\s*["'](\/api\/kb\/web\/search[a-z0-9_]*\/comics)["']/i)
            if (!this.searchRoute) throw "没有找到站点搜索接口，请更新 MangaCopy"
        }
        return this.searchRoute
    }

    comic = {
        link: {
            domains: ["www.copy4000.com", "copy4000.com", "www.mangacopy.com", "mangacopy.com"],
            linkToId: url => {
                const id = this.firstMatch(url, /^https?:\/\/(?:www\.)?(?:copy4000|mangacopy)\.com\/comic\/([^/?#]+)/i)
                return id ? this.decodePath(id) : null
            }
        },
        onClickTag: (namespace, tag) => {
            if (namespace === "题材") {
                const theme = this.tagParams.get(tag) || MangaCopy.themes[tag]
                if (theme) return { action: "category", keyword: tag, param: theme }
            }
            if (namespace === "作者") {
                const author = this.authorParams.get(tag)
                if (author) return { action: "category", keyword: "作者作品", param: "author:" + author }
                return { page: "search", attributes: { text: tag, options: ["author"] } }
            }
            return null
        },
        loadInfo: async id => {
            const url = this.baseUrl + "/comic/" + encodeURIComponent(id)
            const html = await this.getText(url)
            const info = this.withDocument(html, doc => this.parseDetails(doc))
            const key = this.firstMatch(html, /\bvar\s+ccz\s*=\s*['"]([^'"]+)['"]/)
            if (!key) throw "网页没有提供章节信息，请在原站查看"
            const data = await this.loadChapterData(id, key, info.dnts)
            const chapters = this.buildChapterMap(data)
            if (!chapters.size) throw "当前网页没有可用章节"
            return {
                title: info.title, cover: info.cover, description: info.description,
                tags: info.tags, updateTime: info.updateTime, chapters,
                isFavorite: false, subId: info.uuid, url
            }
        },
        loadComments: async (comicId, subId, page, replyTo) => {
            // Cached 2.1.0 details used the web slug instead of the comic UUID.
            if (subId === comicId) {
                const html = await this.getText(this.baseUrl + "/comic/" + encodeURIComponent(comicId))
                subId = this.withDocument(html, doc => this.comicUuid(doc))
            }
            if (!subId) throw "未找到作品编号，请刷新漫画详情后重试"
            return this.loadCommentPage({ comicId: subId, page, replyTo })
        },
        loadChapterComments: async (comicId, epId, page) => {
            if (!epId) throw "未找到章节编号，请重新打开本章"
            return this.loadCommentPage({ epId, page })
        },
        loadEp: async (comicId, epId) => {
            const url = this.baseUrl + "/comic/" + encodeURIComponent(comicId) + "/chapter/" + encodeURIComponent(epId)
            const html = await this.getText(url)
            const key = this.firstMatch(html, /\bvar\s+cct\s*=\s*['"]([^'"]+)['"]/)
            const content = this.firstMatch(html, /\bvar\s+contentKey\s*=\s*['"]([^'"]+)['"]/)
            if (!content || !key) throw "网页没有提供本章图片，请在原站查看"
            const images = this.parseImages(this.decryptWebPayload(content, key))
            if (!images.length) throw "本章图片列表为空"
            return { images }
        },
        onImageLoad: () => ({ headers: this.imageHeaders }),
        onThumbnailLoad: () => ({ headers: this.imageHeaders })
    }

    tagParams = new Map()
    authorParams = new Map()

    comicUuid(doc) {
        const action = doc.querySelector("a.collect[onclick]")?.attributes.onclick || ""
        return this.firstMatch(action, /\bcollect\s*\(\s*['"]([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})['"]/i)
    }

    async loadCommentPage({ comicId, epId, page, replyTo }) {
        const limit = 20
        const target = epId ? "roasts?chapter_id=" + encodeURIComponent(epId)
            : "comments?comic_id=" + encodeURIComponent(comicId)
        let url = "https://api.copy2000.online/api/v3/" + target +
            "&limit=" + limit + "&offset=" + (page - 1) * limit
        if (replyTo) url += "&reply_id=" + encodeURIComponent(replyTo) + "&_update=true"
        const { results } = await this.getJson(url, { Accept: "application/json", "cache-time": "no" })
        if (!Array.isArray(results?.list) || !/^\d+$/.test(results.total)) {
            throw "评论数据格式异常，请稍后重试"
        }
        return {
            comments: results.list.map(item => {
                const name = item.user_name || "匿名用户"
                const count = Number(item.count)
                const hasReplies = !epId && !replyTo && item.id != null && Number.isInteger(count) && count > 0
                return {
                    userName: replyTo && item.parent_user_name ? name + " 回复 " + item.parent_user_name : name,
                    avatar: /^https?:\/\//i.test(item.user_avatar) ? item.user_avatar : null,
                    // Venera interprets HTML tags in otherwise plain user comments.
                    content: String(item.comment ?? "").replace(/</g, "＜"),
                    time: item.create_at || null,
                    replyCount: hasReplies ? count : null,
                    id: hasReplies ? String(item.id) : null
                }
            }),
            maxPage: this.maxPage(results.total, limit)
        }
    }

    parseDetails(doc) {
        const panel = doc.querySelector(".comicParticulars-title")
        const title = panel?.querySelector("h6")?.text.trim()
        if (!title) throw "没有找到漫画详情，请检查原站页面"
        const authors = panel.querySelectorAll('a[href^="/author/"]').map(a => {
            const name = a.text.trim()
            const slug = this.firstMatch(a.attributes.href, /^\/author\/([^/]+)\/comics/)
            if (slug) this.authorParams.set(name, this.decodePath(slug))
            return name
        })
        const themes = panel.querySelectorAll(".comicParticulars-tag a").map(a => {
            const theme = this.firstMatch(a.attributes.href || "", /[?&]theme=([^&#]+)/)
            const name = Object.keys(MangaCopy.themes).find(k => MangaCopy.themes[k] === theme)
                || a.text.trim().replace(/^#/, "")
            if (theme) this.tagParams.set(name, theme)
            return name
        })
        const tags = { "作者": authors, "题材": themes }
        let updateTime = ""
        for (const li of panel.querySelectorAll("li")) {
            const value = li.querySelector(".comicParticulars-right-txt")?.text.trim()
            if (!value) continue
            if (/最[後后]更新/.test(li.text)) updateTime = value
            if (/[狀状][態态]/.test(li.text)) tags["状态"] = [value]
        }
        return {
            title, tags, updateTime,
            uuid: this.comicUuid(doc),
            cover: this.coverOf(panel),
            description: doc.querySelector("p.intro")?.text.trim() || "",
            dnts: doc.getElementById("dnt")?.attributes.value
        }
    }

    async getText(url, headers) {
        const res = await Network.get(url, headers || this.headers)
        if (res.status !== 200) throw "MangaCopy 请求失败，HTTP " + res.status
        if (typeof res.body !== "string" || !res.body.trim()) throw "MangaCopy 返回了空页面"
        return res.body
    }

    async getJson(url, headers) {
        const text = await this.getText(url, headers)
        let data
        try {
            data = JSON.parse(text)
        } catch (_) {
            throw "站点未返回有效数据，请在原站检查访问状态"
        }
        if (data.code && data.code !== 200) throw data.message || "站点错误 " + data.code
        return data
    }

    withDocument(html, read) {
        const doc = new HtmlDocument(html)
        try {
            return read(doc)
        } finally {
            doc.dispose()
        }
    }

    async loadComicsPage(theme, options, page) {
        const [sort, region, status] = options
        const order = { popular: "-popular", oldest: "datetime_updated", least: "popular" }
        let url = this.baseUrl + "/comics?ordering=" + (order[sort] || "-datetime_updated")
        if (theme) url += "&theme=" + encodeURIComponent(theme)
        if (["0", "1", "2"].includes(region)) url += "&region=" + region
        if (["0", "1", "2"].includes(status)) url += "&status=" + status
        url += "&offset=" + (page - 1) * this.pageLimit + "&limit=" + this.pageLimit
        const html = await this.getText(url)
        return this.parseComicsHtmlPage(html, page)
    }

    parseComicsHtmlPage(html, page = 1) {
        const attrs = this.withDocument(html, doc => doc.querySelector(".exemptComic-box")?.attributes)
        if (!attrs?.list || !/^\d+$/.test(attrs.total)) {
            throw "未找到漫画列表，请检查站点是否可访问或页面是否有变化"
        }
        const list = this.parseHtmlListAttribute(attrs.list)
        const total = Number(attrs.total)
        if (!Array.isArray(list) || (!list.length && total > (page - 1) * this.pageLimit)) {
            throw "漫画列表与网页数量不符，请刷新重试"
        }
        return { comics: this.parseComicObjects(list), maxPage: this.maxPage(total, this.pageLimit) }
    }

    parseHtmlListAttribute(raw) {
        // HTML attributes are already decoded by Venera. Convert Python-style
        // string tokens and constants only, preserving quotes inside titles.
        const json = raw.replace(/"[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*'|\b(?:None|True|False)\b/g, token => {
            if (token === "None") return "null"
            if (token === "False" || token === "True") return token.toLowerCase()
            const value = token.slice(1, -1).replace(/\\x([0-9a-fA-F]{2})|\\(.)|"/g, (match, hex, escaped) => {
                if (hex) return "\\u00" + hex
                if (escaped === "'") return "'"
                if (match === '"') return '\\"'
                return match
            })
            return '"' + value + '"'
        })
        try {
            return JSON.parse(json)
        } catch (_) {
            throw "无法解析漫画列表，请检查漫画源更新"
        }
    }

    parseComicObjects(list) {
        return list.map(item => {
            if (!item?.path_word) throw "列表缺少漫画编号"
            return new Comic({
                id: item.path_word,
                title: item.name || item.path_word,
                subtitle: (item.author || []).map(a => a.name).filter(Boolean).join(", "),
                cover: item.cover || this.missingCover,
                tags: (item.theme || []).map(t => t.name).filter(Boolean),
                description: item.brief || ""
            })
        })
    }

    coverOf(element) {
        const image = element.querySelector("img")?.attributes
        return image?.["data-src"] || image?.src || this.missingCover
    }

    parseCards(doc, selector) {
        const comics = []
        for (const item of doc.querySelectorAll(selector)) {
            const href = item.querySelector('a[href^="/comic/"]')?.attributes.href
            const id = this.firstMatch(href || "", /^\/comic\/([^/?#]+)/)
            if (!id) continue
            const title = item.querySelector("p[title]")
            const authors = item.querySelectorAll("span a").map(a => a.text.trim()).filter(Boolean)
            comics.push(new Comic({
                id: this.decodePath(id),
                title: title?.attributes.title || title?.text.trim() || id,
                subtitle: authors.join(", "), cover: this.coverOf(item), tags: []
            }))
        }
        if (!comics.length) throw "未找到作品，请检查网站页面是否已变化"
        return comics
    }

    async loadRankingPage(option, page) {
        if (page > 1) return { comics: [], maxPage: 1 }
        const [type, table] = option.split("_")
        const html = await this.getText(this.baseUrl + "/rank?type=" + type + "&table=" + table)
        const comics = this.withDocument(html, doc => this.parseCards(doc, ".ranking-all-box"))
        return { comics, maxPage: 1 }
    }

    async loadAuthorPage(slug, page) {
        const url = this.baseUrl + "/author/" + encodeURIComponent(slug) +
            "/comics?offset=" + (page - 1) * this.pageLimit + "&limit=" + this.pageLimit
        const html = await this.getText(url)
        return this.withDocument(html, doc => {
            const last = doc.querySelector(".next-all a")?.attributes.href || ""
            const offset = Number(this.firstMatch(last, /[?&]offset=(\d+)/))
            return {
                comics: this.parseCards(doc, ".correlationItem"),
                maxPage: Math.floor(offset / this.pageLimit) + 1
            }
        })
    }

    decodePath(value) {
        try {
            return decodeURIComponent(value)
        } catch (_) {
            return value
        }
    }

    async loadChapterData(id, key, dnts) {
        let url = `${this.baseUrl}/comicdetail/${encodeURIComponent(id)}/chapters`
        let data = await this.getJson(url, {
            ...this.headers,
            "dnts": dnts || "3",
            "Accept": "application/json,text/plain,*/*"
        })
        if (!data.results) {
            throw "Chapter list is empty"
        }
        return this.decryptWebPayload(data.results, key)
    }

    buildChapterMap(data) {
        let groups = data.groups || {}
        let groupKeys = Object.keys(groups).filter(key => (groups[key].chapters || []).length > 0)
        if (groupKeys.length === 0) {
            return new Map()
        }

        if (groupKeys.length === 1) {
            let chapterMap = new Map()
            for (let chapter of groups[groupKeys[0]].chapters || []) {
                chapterMap.set(chapter.id, chapter.name)
            }
            return chapterMap
        }

        let result = new Map()
        for (let key of groupKeys) {
            let group = groups[key]
            let chapterMap = new Map()
            for (let chapter of group.chapters || []) {
                chapterMap.set(chapter.id, chapter.name)
            }
            result.set(group.name || key, chapterMap)
        }
        return result
    }

    parseImages(data) {
        if (Array.isArray(data)) {
            return data.map(e => typeof e === "string" ? e : e.url).filter(e => !!e)
        }
        if (Array.isArray(data.contents)) {
            return data.contents.map(e => typeof e === "string" ? e : e.url).filter(e => !!e)
        }
        if (data.chapter && Array.isArray(data.chapter.contents)) {
            return data.chapter.contents.map(e => typeof e === "string" ? e : e.url).filter(e => !!e)
        }
        if (Array.isArray(data.images)) {
            return data.images.map(e => typeof e === "string" ? e : e.url).filter(e => !!e)
        }
        return []
    }

    decryptWebPayload(value, keyText) {
        let ivText = value.substring(0, 16)
        let cipherHex = value.substring(16)
        let plainBytes = Convert.decryptAesCbc(
            this.hexDecode(cipherHex),
            Convert.encodeUtf8(keyText),
            Convert.encodeUtf8(ivText)
        )
        let plainText = this.stripJsonPadding(Convert.decodeUtf8(plainBytes))
        return JSON.parse(plainText)
    }

    stripJsonPadding(text) {
        text = String(text || "").trim()
        let start = text.search(/[\[{]/)
        if (start > 0) {
            text = text.substring(start)
        }
        let endObject = text.lastIndexOf("}")
        let endArray = text.lastIndexOf("]")
        let end = Math.max(endObject, endArray)
        if (end >= 0 && end < text.length - 1) {
            text = text.substring(0, end + 1)
        }
        return text.replace(/[\u0000-\u001f]+$/g, "").trim()
    }

    hexDecode(hex) {
        if (hex.length % 2 !== 0) {
            throw "Invalid hex data"
        }
        let bytes = new Uint8Array(hex.length / 2)
        for (let i = 0; i < bytes.length; i++) {
            bytes[i] = parseInt(hex.substr(i * 2, 2), 16)
        }
        return bytes.buffer
    }

    firstMatch(text, regex) {
        let match = text.match(regex)
        return match ? match[1] : null
    }

    maxPage(total, limit) {
        total = parseInt(total || 0)
        if (!total) return 1
        return Math.max(1, Math.ceil(total / limit))
    }
}
