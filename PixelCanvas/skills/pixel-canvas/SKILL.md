---
name: pixel-canvas
description: 在 Android Operit 2 中用 Pixel 插件绘制像素画、图标和逐帧素材；需要已启用 pixel。
---
仅在用户要求像素画、涂鸦或精灵图时使用。先激活 pixel，调用 pixel:pixel，参数为 command 和独立的 canvas 名。未安装时提示安装，不用其他生图接口替代。
先规划尺寸、比例、光源、明暗和细节。新作品使用新画布名，避免覆盖已有作品。以分号合并命令。用 oval、rect、rrect、poly、curve、line 起形，用 show --scale 6 或 dump 检查；不要用逐点命令拼主体。补上内部阴影、高光、纹理与表情，再次 show 检查边缘。多帧分别保存并保持统一脚底基线和透明边界。放大用整数倍率。
示例起形：new 32 32;oval 16 16 10 8 #88B895;show --scale 6
执行结果以插件回执为准。用 Markdown 图片语法展示，完整保留工具给出的路径，仅修改图片标题。不要伪造路径，不传送画布到外部服务。
