V53.1 无 R2 静态资源部署增量补丁（非完整全栈版）

1. 解压到 Changan-V15 根目录，与 web、backend 同级。只新增文件，不替换原站。
2. 双击 prepare-v53.cmd。Python 3.10+。生成 v53-cloud/build/assets、manifest.mjs、worker.mjs、wrangler.jsonc、report.txt。原始大文件不动。所有超过25MiB的允许类型资源分割成20MiB块。仅 web 目录允许类型被复制；检查 report.txt 中排除项，若有实际网页依赖的文件类型请先补充允许列表。检查 build/assets 中的全部公开内容（包括 JSON、JS、图片等），自动密钥扫描只是辅助，不能保证无秘密或个人信息。若报告可能密钥，先在本地处理，不要上传。
3. 安装 Node.js LTS https://nodejs.org/ （若已有可跳过）。在项目根目录 PowerShell 执行 node v53-cloud/test-worker.mjs 可做本地模拟检查。模拟不代表 Cloudflare 实际环境。
4. 在 PowerShell 执行 npx --yes wrangler@4 login，浏览器授权自己的 Cloudflare 账号。不要分享 token。确认账户与已创建 Worker 一致。
5. 双击 deploy-v53.cmd，确认将部署到 changan1000（会替换该 Worker 当前版本；如其中已有重要代码，先备份或在 build/wrangler.jsonc 改名）。不需要 GitHub 或 R2，不要发布原项目仓库。若上次 prepare 失败，旧 build 可能仍存在，务必不要部署旧 build。
6. 打开 Wrangler 输出的 HTTPS 地址。测试首页、各栏目、视频拖动、模型、摄像头、手机流量。/api/health 显示 backend_ready:false 是预期结果。照片环廊 API 已适配；其余 API 返回 503，不伪造 AI 或账号结果。若需正式比赛完整功能，须继续 V53.2/V53.3。保留原本地版。
7. 测试 Range：在 PowerShell 用 curl.exe -I "实际网址/My3DAgent/model.glb"；用 curl.exe -s -D - -o NUL -H "Range: bytes=20971517-20971524" "实际网址/My3DAgent/model.glb"，预期 206、Content-Range 和长度8。视频路径使用浏览器实际请求地址。检查浏览器开发者工具网络错误。关机后手机流量测试。
8. 免费限制：所有请求先经过 Worker（含静态资源），受免费请求/CPU/子请求限制；大资源跨块流式读取，实际速度、Cloudflare 资源绑定 Range 行为及大陆网络未验证。没有绑卡步骤，但账号实际资格、平台限制及后续模型费用以实际为准。
9. 回退：原本地站未改动，继续 start-v51.cmd；云端可在 Cloudflare Worker 部署历史回滚。删除补丁生成目录不影响原始文件。

GitHub 可选：建议不要将整个原项目或生成目录直接发布。gitignore-suggested.txt 是建议规则，不自动修改已有 .gitignore；已提交的敏感文件不会因添加忽略规则而从历史消失。若要 GitHub 自动部署，需要另行设置独立安全仓库及构建流程。本阶段直接 Wrangler 上传最简单。
