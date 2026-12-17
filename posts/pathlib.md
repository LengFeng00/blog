{"title":"用 Python 预览文件改名计划","date":"2026-12-17","category":"编程实践","tags":["Python","文件管理"],"image":"desk","summary":"用 pathlib 列出改名前后的文件路径，把重名和覆盖问题留在预览阶段。"}

手头有一批文件，名字里有空格，想统一替换成下划线。这件事听起来很简单，直到同一个目录里同时出现了 `leaf 01.txt` 和 `leaf_01.txt`。

## 先列出计划

下面这段 Python 只读取当前目录，列出需要调整的普通文件。它会跳过子目录和符号链接，不会写入磁盘。

```python
from pathlib import Path

folder = Path(".")
targets = set()
for src in sorted(folder.iterdir()):
    if src.is_symlink() or not src.is_file() or " " not in src.name:
        continue
    dst = src.with_name(src.name.replace(" ", "_"))
    conflict = dst.exists() or dst.is_symlink() or dst in targets
    status = "冲突" if conflict else "待确认"
    print(f"[{status}] {src.name!r} -> {dst.name!r}")
    targets.add(dst)
```

## 两种容易漏掉的冲突

第一种是目标已经存在。开头那两个文件就属于这种情况。第二种更隐蔽，`a_ b.txt` 和 `a _b.txt` 都会变成 `a__b.txt`。即使目录里原本没有这个名字，两个文件也会撞在一起。例子中的集合就用来记住前面出现过的目标。

## 留下可核对的清单

建议把预览输出保存在待处理目录之外，先看所有标为“冲突”的行，再抽查几行“待确认”。如果还有表格或脚本引用旧文件名，也把它们记在旁边。预览只能反映当时的目录状态，实际改名前还需要重新检查。

延伸阅读可参见 [Python 官方 pathlib 文档](https://docs.python.org/zh-cn/3/library/pathlib.html)。
