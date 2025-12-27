from pathlib import Path
import re
from neo4j import GraphDatabase

NEO4J_URI = "bolt://localhost:7687"
NEO4J_USER = "neo4j"
NEO4J_PASSWORD = "xp991902"
NEO4J_DATABASE = "neo4j"  # ✅必须和 .env 一致（全小写）

DISHES_DIR = Path("D:\DZ\What-to-eat-today-main - 副本 - 副本\data\dishes")  # 如果不对，改成你的真实路径

def extract(md: str, title: str) -> str:
    m = re.search(rf"##\s*{re.escape(title)}\s*\n([\s\S]*?)(?=\n##|\Z)", md, re.I)
    return m.group(1).strip() if m else ""

def parse_list(text: str):
    items = []
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        line = re.sub(r"^[-*•\s]+", "", line)
        line = re.sub(r"^\d+[\.、]\s*", "", line)
        if line:
            items.append(line)
    return items

def find_recipe_file(folder: Path):
    # 更稳：优先找 md/markdown/txt，且排除图片
    for p in folder.iterdir():
        if p.is_file() and p.suffix.lower() in [".md", ".markdown", ".txt"]:
            return p
    return None

def main():
    print("DISHES_DIR =", DISHES_DIR.resolve())
    if not DISHES_DIR.exists():
        raise FileNotFoundError(f"找不到菜谱目录: {DISHES_DIR.resolve()}")

    driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))
    imported = 0

    with driver.session(database=NEO4J_DATABASE) as s:
        # 可选：如果你想“重新来一遍”，取消下面三行注释（会清空 znxt 库所有节点！）
        # s.run("MATCH (n) DETACH DELETE n")
        # print("⚠️ 已清空 znxt 数据库")

        s.run("CREATE CONSTRAINT IF NOT EXISTS FOR (r:Recipe) REQUIRE r.id IS UNIQUE")
        s.run("CREATE INDEX IF NOT EXISTS FOR (i:Ingredient) ON (i.name)")

        for cat_dir in DISHES_DIR.iterdir():
            if not cat_dir.is_dir():
                continue
            cat = cat_dir.name

            for dish_dir in cat_dir.iterdir():
                if not dish_dir.is_dir():
                    continue
                dish = dish_dir.name

                f = find_recipe_file(dish_dir)
                if not f:
                    continue

                md = f.read_text(encoding="utf-8", errors="ignore")
                rid = f"{cat}-{dish}"

                ing_text = extract(md, "必备原料和工具") or extract(md, "食材") or extract(md, "材料")
                step_text = extract(md, "步骤") or extract(md, "做法") or extract(md, "烹饪步骤")
                ings = parse_list(ing_text)[:30] if ing_text else []
                steps = parse_list(step_text)[:30] if step_text else []

                s.run(
                    "MERGE (r:Recipe {id:$id}) "
                    "SET r.name=$name, r.category=$cat, r.content=$c",
                    id=rid, name=dish, cat=cat, c=md[:20000]
                )

                for ing in ings:
                    s.run(
                        "MATCH (r:Recipe {id:$rid}) "
                        "MERGE (i:Ingredient {name:$n}) "
                        "MERGE (r)-[:USES]->(i)",
                        rid=rid, n=ing
                    )

                for i, st in enumerate(steps, 1):
                    s.run(
                        "MATCH (r:Recipe {id:$rid}) "
                        "CREATE (s:CookingStep {recipeId:$rid, stepNumber:$n, description:$d}) "
                        "CREATE (r)-[:HAS_STEP]->(s)",
                        rid=rid, n=i, d=st
                    )

                imported += 1
                if imported % 50 == 0:
                    print("已导入", imported)

    driver.close()
    print("✅ 导入完成，共导入", imported)

if __name__ == "__main__":
    main()
