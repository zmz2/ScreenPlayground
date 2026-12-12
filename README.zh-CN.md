# ScreenPlayground

**一个用真实浏览器交互观察 GUI Agent 任务进展的可控测试平台** · [English](README.md)

AAAI 2027 · Mingzhou Zhang、Runliang Niu、Qianli Xing、Qi Wang

任务失败时，智能体究竟做到了哪一步？ScreenPlayground 让智能体通过截图操作网页，由应用记录检查点，再由独立评估器检查终态。论文分析的六个系统中，有 435 次执行完成了全部有序检查点，其中 166 次仍未通过终评。

![交互、检查点与终态评估的关系](docs/assets/framework.png)

## 复算论文结果

从仓库根目录运行。主表和主图数据只依赖 Python 标准库，无需浏览器、GPU 或 API。

```bash
python3 paper/reproduce.py
```

结果保存在 `artifacts/paper/`。`table1.csv` 覆盖 9 个系统的 7,560 条终态记录。`table2.csv` 是同任务的 Qwen3-VL-8B 与 4B 配对结果。`figure4a.csv` 提供 435 和 166 的分子分母。`figure5a.csv`、`figure5b.csv` 和 `figure6_cases.csv` 分别列出过程指标、动作后的反应和案例步骤。[复算指南](paper/README.md) 列出了计算代码、原始输入表、作图命令和抽样方法。

## 在浏览器里体验一次

安装 Node.js 22.12+、npm 和 Python 3.12。在终端一运行以下命令，保持预览服务开启。

```bash
npm --prefix fake-apps ci --ignore-scripts --no-audit --no-fund
npm --prefix fake-apps run browser
npm --prefix fake-apps run build
npm --prefix fake-apps run preview
```

在终端二进入仓库根目录。以下两个示例用固定动作操作浏览器，无需模型。

```bash
python3 examples/replay_museum.py
python3 examples/replay_museum.py --stop-early
```

第一条回放在第 2、6、9 步选中健康度最低的展品、创建 P1 工单、启动工单，终评通过。第二条在选中展品后就宣告成功，终评拒绝。终端会打印相应的截图和日志位置。

要接入自己的模型，请看[评测指南](docs/evaluation.md)。要核对实验设置，请看[模型注册表](paper/data/terminal/model-registry.csv)、[任务定义](fake-apps/config/rl-apps/)和[评测协议](configs/experiment_protocols/)。引用方式见[英文首页](README.md#citation)。项目采用 [MIT 许可证](LICENSE)。
