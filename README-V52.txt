V52 公网部署补丁（保留本机 V51 全部文件）
1. 解压到原项目根目录（与 backend、web、start-v51.cmd 同级），无需上传任何图片视频。
2. 关闭原来的本地网页服务。打开 Windows 终端，执行 winget install --id Cloudflare.cloudflared -e，安装后重新打开终端。也可从 https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/ 下载 Windows cloudflared.exe 放在项目根目录。
3. 双击 start-public-v52.cmd。等待 PUBLIC URL: https://xxx.trycloudflare.com，复制到手机浏览器。临时链接每次启动可能变化，电脑不能关机或休眠；快速隧道仅用于测试，不保证持续可用，不支持 SSE，其他流式接口也需实测。
4. 默认关闭百炼和高德付费接口，使用本地知识库。若确实要启用并已设置 API 配额，在项目目录终端运行 start-public-v52.cmd --ai 。密钥留在原有本地 .env，切勿上传或发给别人。公开访客可能消耗额度。
5. 公网注册使用独立 data/public-v52.sqlite3，不公开或复制原有个人数据库。原项目启动方式不变。公网服务仍为比赛演示用途，不是经过完整安全审计的生产服务。
6. 固定域名：Cloudflare 控制台 Zero Trust > Networks > Tunnels（界面可能称 Connectors），创建 Cloudflared 隧道，按控制台命令在电脑安装连接器（token 不外传），添加公开应用路由，服务类型 HTTP，地址 localhost:8916，选择已接入 Cloudflare 的域名和子域名。然后在项目目录运行 start-public-v52.cmd --hostname 你的完整子域名（不要带 https://）。此模式不自行启动连接器，需要控制台显示连接器在线。不要覆盖旧 Pages 项目。固定域名需要已有可用域名；电脑仍须在线。
7. 测试 /api/health、首页、展厅、手机摄像头授权、注册和西西问答。若提示端口占用，先关闭旧服务，或使用 --port 8917 并同步修改固定隧道路由。
说明：此补丁不是 Pages 静态上传包。它通过 Cloudflare Tunnel 将本机完整 Python 服务安全地连接到 HTTPS 公网，不必迁移后端。若需要关机后仍可访问，必须另行部署云服务器/容器。
