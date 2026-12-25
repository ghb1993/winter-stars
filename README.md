# Winter Stars · 一树星光

[打开制作页](https://ghb1993.github.io/winter-stars/)

点击礼盒，拖动旋转圣诞树。右上角「改名与定制」可编辑爱心烟花名字、祝福和信件。「更多」里可上传照片、启用摄像头手势、导出 MP4 或保存离线网页。浏览器禁止有声自动播放时，点击礼盒会再次启动配乐。

普通页的草稿保存在当前浏览器中。带密钥的礼物页只在内存中修改，刷新后恢复原礼物。静态网站不提供云端改写功能。请勿公开包含密钥的完整网址、私人视频或离线网页。自行部署可以省略 stars.bin，该文件只用于原有加密礼物。

## 本地开发

使用 Node.js 20 或更新版本。运行 npm install 和 npm run build 生成 index.html。用 python3 -m http.server 8080 --bind 127.0.0.1 预览。部署时将构建结果和音频、手势模型及运行文件放在同一级目录。摄像头和 WebCodecs 需要 HTTPS 或 localhost。

## 4K 视频

在支持 WebGL、H.264 和 AAC 编码的桌面浏览器中选择「更多 → 导出 4K 视频」。导出 12 秒横屏树景，包含当前照片、铭牌和背景音乐。逐帧渲染 3840 × 2160、30 fps，共 360 帧。导出时请保持页面打开。视频不含网页按钮、信件弹窗或完整纪念电影。设备不支持时，可用「送出礼物」中的普通录制。

## 许可

原创程序代码采用 MIT 许可。私人数据及密文、音乐、模型和第三方组件不属于本项目的 MIT 授权。依赖见 package.json 和 THIRD-PARTY.txt。手势运行库来自 MediaPipe Tasks Vision 0.10.14，模型来自 [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker)。配乐来源见 music-credit.json。
