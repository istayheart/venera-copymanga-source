# MangaCopy 漫画源

在 [Venera](https://github.com/venera-app/venera) 中浏览、搜索和阅读[拷贝漫画网页版](https://www.copy4000.com/)的作品。

## 添加漫画源

在 Venera 中打开 **漫画源 → 漫画源列表**，把下面的地址粘贴到 **仓库地址** 中。

```text
https://cdn.jsdelivr.net/gh/istayheart/venera-copymanga-source@main/index.json
```

1. 点击 **刷新**，找到 **MangaCopy**，点击 **添加**。
2. 返回 **分类 → MangaCopy → 主题**，点开「爱情」或「冒险」查看漫画列表。
3. 也可以在 **发现** 中打开「MangaCopy 最新」或「MangaCopy 排行」。

如果 MangaCopy 右侧已显示对勾，说明已经安装，可以直接检查更新。

### 其他安装方式

- **直接添加**：将下方脚本地址粘贴到 **漫画源 → 添加漫画源** 的 URL 输入框，点击右侧对勾。
- **本地导入**：下载 [mangacopy_web.js](https://raw.githubusercontent.com/istayheart/venera-copymanga-source/main/mangacopy_web.js)，在 **漫画源 → 使用配置文件** 中选择该文件。

```text
https://cdn.jsdelivr.net/gh/istayheart/venera-copymanga-source@main/mangacopy_web.js
```
## 功能入口

| 入口 | 可用功能 |
| --- | --- |
| 发现 → MangaCopy 最新 | 按更新时间浏览，支持翻页 |
| 分类 → MangaCopy → 主题或展会 | 按更新时间或热度排序，可组合筛选地区和连载状态 |
| 分类 → MangaCopy → 排行 | 切换男频、女频的日榜、周榜、月榜和总榜。「发现」中的排行默认展示男频日榜 |
| 搜索 → MangaCopy | 搜索全部内容，或限定标题、作者、汉化组 |
| 漫画详情 | 查看简介、更新日期、状态和章节。点击作者查看其他作品，点击题材进入同类列表 |
| 漫画详情 → 评论 | 查看作品评论，向下滚动加载更多。点击评论下的回复数查看对话 |
| 阅读器 → 章节评论 | 查看当前章节的评论，需客户端支持 |

评论功能从 2.2.0 开始提供，只能查看，不能发言。评论按需加载，评论服务不可用时仍可正常阅读。

**找不到标签页，或者分类打开后空白怎么办？**

- 在「发现」或「分类」的标签栏右侧点击 **添加**，查看对应页面是否已启用。英文界面中的发现页名称为 `Latest` 和 `Ranking`。
- 确认使用的是 **MangaCopy**。它可以与名称为「拷贝漫画」的其他源同时安装。
- 先切回「全部地区」「全部状态」并返回第 1 页。原站部分筛选的总页数可能偏大，最后几页可能没有结果。
- 如果仍然空白，请在浏览器中打开[原站分类页](https://www.copy4000.com/comics)检查访问情况。个别作品在原站没有封面时会显示占位图。

本源使用网站公开提供的内容，不提供账号登录或网站书架同步。遇到问题请在[本仓库反馈](https://github.com/istayheart/venera-copymanga-source/issues)，附上 Venera 版本、漫画源版本、复现步骤和错误提示。分享日志前请移除 Cookie、令牌和个人信息。

## 开发与测试

当前脚本为 [mangacopy_web.js](./mangacopy_web.js)，仓库索引为 [index.json](./index.json)。带版本号的旧脚本保留用于历史版本。开发接口见 [Venera Comic Source 文档](https://github.com/venera-app/venera/blob/master/doc/comic_source.md)。

```sh
pnpm install --frozen-lockfile
pnpm test
```

默认只运行离线测试。要额外检查原站列表、搜索、详情、图片和评论请求，可在 PowerShell 中运行以下命令。

```powershell
$previousLive = $env:LIVE
try {
    $env:LIVE = '1'
    pnpm test
} finally {
    $env:LIVE = $previousLive
}
```
