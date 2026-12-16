# 桂林理工大学南宁分校 · 空港校区 3D 漫游

这是一个参考 [campus-3d-modeling](https://github.com/suhao1314/campus-3d-modeling) 思路制作的 Three.js 校园 3D 概念模型，采用场地数据驱动、建筑/地标配置、程序化建模和浏览器漫游。

> **模型状态：可交互概念白模，不是实景测绘模型。** 建筑相对坐标、占地、层高、道路和地形均为估放值，不能用于真实导航、施工或测绘。

## 在线预览

仓库配置了 GitHub Actions 自动部署。首次部署成功后访问：

**https://kondrascamila799-gif.github.io/gllgdx.zip/**

## 本地运行

需要 Node.js 18 或更高版本：

```bash
npm install
npm run dev
```

## 当前场景

空港校区入口、八栋命名教学楼、图书馆、实训楼、行政楼、体育馆、运动场、宿舍组团、飞梦湖及凉亭。坐标和建筑尺度为估放值，等待校园总平面图和实景照片校准。

## 交互

鼠标拖动旋转、滚轮缩放、点击地点定位、搜索、自动漫游、显示/隐藏标签和绿化、导出 GLB。

## Blender

安装 Blender 4.x 后：

```bash
blender -b --python scripts/build_blender.py -- --output ./output/GLUT-Nanning-Airport-Campus.blend
```

## 项目结构

- `src/main.js`：Three.js 场景、程序化建模和交互
- `src/style.css`：界面样式
- `public/data/campus-layout.json`：校园地点和建筑布局数据
- `scripts/build_blender.py`：Blender 白模生成脚本
- `.github/workflows/deploy.yml`：GitHub Pages 自动部署

## 参考

- [campus-3d-modeling](https://github.com/suhao1314/campus-3d-modeling)
- [学校校园地图与校区地址](https://nnfx.glut.edu.cn/xydt.htm)
- [学校校园风光](https://nnfx.glut.edu.cn/fxgaikuang/xyfg.htm)
- [楼宇凉亭命名资料](https://nnfx.glut.edu.cn/info/1033/7767.htm)
