import os
import re

ROOT_DIR = r"D:\DZ\What-to-eat-today-main\data\dishes"

DEFAULT_STEPS = [
    "处理食材，清洗并准备好所有原料",
    "热锅倒油，放入香料炒出香味",
    "加入主料，大火翻炒至变色",
    "加入调味料，翻炒均匀",
    "加入适量液体，小火焖煮至入味",
    "大火收汁，调整口味后出锅"
]

def has_steps(content: str) -> bool:
    return bool(re.search(r"##\s*步骤", content))

def insert_steps(content: str) -> str:
    steps_md = "\n## 步骤\n"
    for i, step in enumerate(DEFAULT_STEPS, 1):
        steps_md += f"{i}. {step}\n"

    # 优先插在“必备原料和工具”后面
    match = re.search(r"(##\s*必备原料和工具[\s\S]*?)(\n##|\Z)", content)
    if match:
        insert_pos = match.end(1)
        return content[:insert_pos] + "\n" + steps_md + content[insert_pos:]

    # 否则插在文末
    return content.rstrip() + "\n\n" + steps_md


def process_md_file(path: str):
    with open(path, "r", encoding="utf-8") as f:
        content = f.read()

    if has_steps(content):
        return False

    new_content = insert_steps(content)

    with open(path, "w", encoding="utf-8") as f:
        f.write(new_content)

    return True


def main():
    updated = 0
    scanned = 0

    for root, _, files in os.walk(ROOT_DIR):
        for file in files:
            if file.endswith(".md"):
                scanned += 1
                full_path = os.path.join(root, file)
                if process_md_file(full_path):
                    updated += 1
                    print(f"✅ 已补步骤: {full_path}")

    print("\n========== 完成 ==========")
    print(f"扫描文件数: {scanned}")
    print(f"新增步骤文件数: {updated}")


if __name__ == "__main__":
    main()
