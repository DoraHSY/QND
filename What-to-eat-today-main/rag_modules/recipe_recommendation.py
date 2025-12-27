"""
菜谱推荐模块
负责处理菜谱推荐逻辑和菜谱详情获取
"""

import logging
import json
import random
import os
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

class RecipeRecommendationManager:
    """
    菜谱推荐管理器
    
    功能：
    1. 随机菜谱推荐
    2. 菜谱详情获取
    3. 备用推荐数据
    4. 图片URL处理
    5. 菜谱全局搜索（新增）
    """

    def __init__(self):
        """初始化推荐管理器"""
        self.index_file = "data/recipes_with_images.json"
        self.dishes_dir = "data/dishes"

    def get_random_recipes_with_images(self, limit: int = 3) -> List[Dict[str, Any]]:
        """从预生成的索引文件获取随机的有图片的菜谱推荐"""
        try:
            # 读取预生成的索引文件
            if not os.path.exists(self.index_file):
                logger.warning(f"菜谱索引文件不存在: {self.index_file}")
                return self._get_fallback_recommendations(limit)

            with open(self.index_file, 'r', encoding='utf-8') as f:
                recipes_data = json.load(f)

            if not recipes_data:
                logger.warning("菜谱索引文件为空")
                return self._get_fallback_recommendations(limit)

            # 转换为API格式
            recipes_with_images = []
            for i, recipe_data in enumerate(recipes_data):
                # 生成随机难度
                difficulties = ['easy', 'medium', 'hard']
                difficulty = random.choice(difficulties)

                # 处理图片URL
                image_url = self._process_image_url(recipe_data)

                # 新增：提前读取菜谱的食材和步骤（让推荐列表也能显示基础数据）
                detailed_content = self._read_recipe_markdown(recipe_data.get('name', ''))

                recipe = {
                    "id": f"recipe_{i + 1}",
                    "name": recipe_data.get('name', '未知菜谱'),
                    "description": recipe_data.get('description', '美味可口的经典菜谱'),
                    "category": recipe_data.get('category', '家常菜'),
                    "imageUrl": image_url or f"https://via.placeholder.com/300x200?text={recipe_data.get('name', 'Recipe')}",
                    "cookingTime": recipe_data.get('cooking_time', 30),
                    "prepTime": 15,
                    "servings": 2,
                    "difficulty": difficulty,
                    "rating": round(random.uniform(4.0, 5.0), 1),  # 随机评分
                    "tags": recipe_data.get('tags', []),
                    # 核心修改：添加rawIngredients/rawSteps字段，返回纯字符串数组
                    "ingredients": [],  # 结构化食材留空（前端用rawIngredients）
                    "rawIngredients": detailed_content.get('ingredients', []),
                    "steps": [],  # 结构化步骤留空（前端用rawSteps）
                    "rawSteps": detailed_content.get('steps', []),
                    "markdownPath": recipe_data.get('file_path', ''),
                    "createdAt": "2024-01-01T00:00:00Z",
                    "updatedAt": "2024-01-01T00:00:00Z"
                }
                recipes_with_images.append(recipe)

            # 随机选择指定数量的菜谱
            if len(recipes_with_images) >= limit:
                selected_recipes = random.sample(recipes_with_images, limit)
            else:
                selected_recipes = recipes_with_images[:limit]
                # 如果不够，用备用数据补充
                if len(selected_recipes) < limit:
                    fallback = self._get_fallback_recommendations(limit - len(selected_recipes))
                    selected_recipes.extend(fallback)

            logger.info(f"从索引文件加载 {len(recipes_with_images)} 个菜谱，返回 {len(selected_recipes)} 个随机推荐")
            return selected_recipes

        except Exception as e:
            logger.error(f"从索引文件获取菜谱失败: {e}")
            return self._get_fallback_recommendations(limit)

    def _process_image_url(self, recipe_data: Dict[str, Any]) -> Optional[str]:
        """处理菜谱图片URL"""
        try:
            image_url = recipe_data.get('image_url', '')
            file_path = recipe_data.get('file_path', '')

            if image_url and not image_url.startswith('http'):
                if file_path:
                    # 处理相对路径（去掉 ./ 前缀）
                    if image_url.startswith('./'):
                        image_url = image_url[2:]

                    # 构建GitHub LFS媒体URL
                    # 从file_path中提取dishes目录后的路径
                    if 'dishes' in file_path:
                        # 找到dishes的位置，提取dishes后面的路径
                        dishes_index = file_path.find('dishes')
                        if dishes_index != -1:
                            # 提取从dishes开始到文件名之前的路径
                            path_after_dishes = file_path[dishes_index:].replace('\\', '/')
                            # 移除文件名，只保留目录路径
                            dir_path = '/'.join(path_after_dishes.split('/')[:-1])
                            github_path = f"{dir_path}/{image_url}"
                        else:
                            github_path = image_url
                    else:
                        github_path = image_url

                    # 使用正确的GitHub LFS媒体URL
                    github_base = "https://media.githubusercontent.com/media/FutureUnreal/HowToCook/master/"
                    full_url = github_base + github_path
                    logger.info(f"转换后的GitHub图片URL: {full_url}")
                    return full_url

            return image_url if image_url.startswith('http') else None

        except Exception as e:
            logger.warning(f"处理图片URL失败: {e}")
            return None

    def _get_fallback_recommendations(self, limit: int = 6) -> List[Dict[str, Any]]:
        """备用推荐菜谱（当数据库查询失败时使用）"""
        # 核心修改：添加rawIngredients/rawSteps字段，确保备用数据也能被前端识别
        fallback_recipes = [
            {
                "id": "fallback_001",
                "name": "红烧肉",
                "description": "肥瘦相间，入口即化的经典家常菜",
                "category": "家常菜",
                "imageUrl": "https://via.placeholder.com/300x200?text=红烧肉",
                "cookingTime": 60,
                "prepTime": 15,
                "servings": 4,
                "difficulty": "medium",
                "rating": 4.8,
                "tags": ["家常菜", "下饭", "经典"],
                "ingredients": [],  # 结构化食材留空
                "rawIngredients": ["五花肉500g", "姜片5片", "葱段10g", "冰糖10g", "生抽2勺", "老抽1勺"],
                "steps": [],  # 结构化步骤留空
                "rawSteps": ["五花肉焯水，捞出沥干", "锅中放少许油，放入冰糖炒出糖色", "加入五花肉翻炒上色", "加姜片、葱段和调料，加水焖煮40分钟"],
                "createdAt": "2024-01-01T00:00:00Z",
                "updatedAt": "2024-01-01T00:00:00Z"
            },
            {
                "id": "fallback_002",
                "name": "西红柿鸡蛋",
                "description": "酸甜开胃，营养丰富的国民菜",
                "category": "家常菜",
                "imageUrl": "https://via.placeholder.com/300x200?text=西红柿鸡蛋",
                "cookingTime": 15,
                "prepTime": 10,
                "servings": 2,
                "difficulty": "easy",
                "rating": 4.6,
                "tags": ["简单", "营养", "下饭"],
                "ingredients": [],
                "rawIngredients": ["西红柿2个", "鸡蛋3个", "盐1勺", "糖半勺"],
                "steps": [],
                "rawSteps": ["鸡蛋打散炒熟盛出", "西红柿切块炒出汁", "加入鸡蛋翻炒，加盐和糖调味"],
                "createdAt": "2024-01-01T00:00:00Z",
                "updatedAt": "2024-01-01T00:00:00Z"
            },
            {
                "id": "fallback_003",
                "name": "宫保鸡丁",
                "description": "麻辣鲜香，经典川菜代表",
                "category": "川菜",
                "imageUrl": "https://via.placeholder.com/300x200?text=宫保鸡丁",
                "cookingTime": 25,
                "prepTime": 20,
                "servings": 3,
                "difficulty": "medium",
                "rating": 4.7,
                "tags": ["川菜", "麻辣", "经典"],
                "ingredients": [],
                "rawIngredients": ["鸡胸肉200g", "花生米50g", "干辣椒5个", "花椒1勺", "生抽1勺", "醋1勺"],
                "steps": [],
                "rawSteps": ["鸡胸肉切丁腌制", "花生米炸熟备用", "锅中放油，炒香干辣椒和花椒", "加入鸡丁翻炒，加调料调味，最后放花生米"],
                "createdAt": "2024-01-01T00:00:00Z",
                "updatedAt": "2024-01-01T00:00:00Z"
            }
        ]
        return fallback_recipes[:limit]

    def get_recipe_by_id(self, recipe_id: str) -> Optional[Dict[str, Any]]:
        """根据ID获取菜谱详情"""
        try:
            # 首先尝试从索引文件获取菜谱信息
            if not os.path.exists(self.index_file):
                logger.warning(f"菜谱索引文件不存在: {self.index_file}")
                return None

            with open(self.index_file, 'r', encoding='utf-8') as f:
                recipes_data = json.load(f)

            # 根据ID查找菜谱（ID格式：recipe_1, recipe_2, ...）
            recipe_index = None
            if recipe_id.startswith('recipe_'):
                try:
                    recipe_index = int(recipe_id.split('_')[1]) - 1
                except (ValueError, IndexError):
                    logger.warning(f"无效的菜谱ID格式: {recipe_id}")
                    return None

            if recipe_index is None or recipe_index >= len(recipes_data):
                logger.warning(f"菜谱ID不存在: {recipe_id}")
                # 核心修改：备用数据添加rawIngredients/rawSteps
                fallback_recipe = {
                    "id": recipe_id,
                    "name": "默认菜谱",
                    "description": "暂无详细信息",
                    "category": "家常菜",
                    "imageUrl": "https://via.placeholder.com/300x200?text=默认菜谱",
                    "cookingTime": 30,
                    "prepTime": 15,
                    "servings": 2,
                    "difficulty": "medium",
                    "rating": 4.5,
                    "tags": [],
                    "ingredients": [],
                    "rawIngredients": ["暂无食材信息"],
                    "steps": [],
                    "rawSteps": ["暂无步骤信息"],
                    "markdownPath": "",
                    "markdownContent": "",
                    "createdAt": "2024-01-01T00:00:00Z",
                    "updatedAt": "2024-01-01T00:00:00Z"
                }
                return fallback_recipe

            recipe_data = recipes_data[recipe_index]

            # 处理图片URL
            image_url = self._process_image_url(recipe_data)

            # 尝试读取详细内容
            detailed_content = self._read_recipe_markdown(recipe_data.get('name', ''))

            # 核心修改：提取食材和步骤，添加兜底
            ingredients = detailed_content.get('ingredients', [])
            steps = detailed_content.get('steps', [])
            if not ingredients:
                ingredients = ["暂无食材信息"]
            if not steps:
                steps = ["暂无步骤信息"]

            recipe_detail = {
                "id": recipe_id,
                "name": recipe_data.get('name', '未知菜谱'),
                "description": recipe_data.get('description', '美味可口的经典菜谱'),
                "category": recipe_data.get('category', '家常菜'),
                "imageUrl": image_url or f"https://via.placeholder.com/300x200?text={recipe_data.get('name', 'Recipe')}",
                "cookingTime": recipe_data.get('cooking_time', 30),
                "prepTime": 15,
                "servings": 2,
                "difficulty": random.choice(['easy', 'medium', 'hard']),
                "rating": round(random.uniform(4.0, 5.0), 1),
                "tags": recipe_data.get('tags', []),
                # 核心修改：添加rawIngredients/rawSteps字段
                "ingredients": [],  # 结构化食材留空
                "rawIngredients": ingredients,
                "steps": [],  # 结构化步骤留空
                "rawSteps": steps,
                "markdownPath": recipe_data.get('file_path', ''),
                "markdownContent": detailed_content.get('content', ''),
                "createdAt": "2024-01-01T00:00:00Z",
                "updatedAt": "2024-01-01T00:00:00Z"
            }

            logger.info(f"成功获取菜谱详情: {recipe_detail['name']}")
            return recipe_detail

        except Exception as e:
            logger.error(f"获取菜谱详情失败: {e}")
            # 核心修改：异常数据添加rawIngredients/rawSteps
            return {
                "id": recipe_id,
                "name": "未知菜谱",
                "description": "获取详情失败",
                "category": "家常菜",
                "imageUrl": "https://via.placeholder.com/300x200?text=未知菜谱",
                "cookingTime": 30,
                "prepTime": 15,
                "servings": 2,
                "difficulty": "medium",
                "rating": 4.0,
                "tags": [],
                "ingredients": [],
                "rawIngredients": ["获取食材信息失败"],
                "steps": [],
                "rawSteps": ["获取步骤信息失败"],
                "markdownPath": "",
                "markdownContent": "",
                "createdAt": "2024-01-01T00:00:00Z",
                "updatedAt": "2024-01-01T00:00:00Z"
            }

    def _read_recipe_markdown(self, recipe_name: str) -> Dict[str, Any]:
        """读取菜谱的原始Markdown文件（新增：提取「计算」部分的食材数量，匹配到食材列表）"""
        try:
            if not os.path.exists(self.dishes_dir):
                logger.warning(f"菜谱目录不存在: {self.dishes_dir}")
                return {"ingredients": [], "steps": [], "content": ""}

            # 优化：模糊搜索文件时，支持更宽松的匹配（比如菜谱名称有空格/符号）
            target_file = None
            recipe_name_lower = recipe_name.lower().replace(' ', '').replace('_', '').replace('-', '')
            for root, dirs, files in os.walk(self.dishes_dir):
                for file in files:
                    if file.endswith('.md'):
                        # 处理文件名，去掉空格/符号后匹配
                        file_name_clean = file[:-3].lower().replace(' ', '').replace('_', '').replace('-', '')
                        if recipe_name_lower in file_name_clean or file_name_clean in recipe_name_lower:
                            target_file = os.path.join(root, file)
                            break
                if target_file:
                    break

            if not target_file:
                logger.warning(f"未找到菜谱文件: {recipe_name}")
                return {"ingredients": [], "steps": [], "content": ""}

            with open(target_file, 'r', encoding='utf-8') as f:
                content = f.read()

            # 初始化变量
            ingredients = []  # 存储「必备原料」的纯食材名
            ingredient_quantity_map = {}  # 存储「计算」部分的食材-数量映射 {食材名: 数量}
            steps = []
            lines = content.split('\n')

            # ========== 核心配置：区域标记和关键词 ==========
            in_ingredient_section = False
            in_calculate_section = False  # 新增：计算区域标记
            in_step_section = False

            # 食材区间：「必备原料和工具」→「计算」/「操作」
            ingredient_start = ["必备原料和工具", "原料", "食材", "配料", "## 必备原料和工具", "### 必备原料和工具"]
            ingredient_end = ["计算", "## 计算", "### 计算", "操作", "## 操作", "### 操作"]
            # 计算区间：「计算」→「操作」（新增）
            calculate_start = ["计算", "## 计算", "### 计算"]
            calculate_end = ["操作", "## 操作", "### 操作"]
            # 步骤区间：「操作」→「附加内容」
            step_start = ["操作", "## 操作", "### 操作"]
            step_end = ["附加内容", "## 附加内容", "### 附加内容"]

            # 逐行处理Markdown内容
            for line in lines:
                original_line = line
                line_stripped = line.strip()

                # ========== 1. 处理食材区域 ==========
                if any(start in line_stripped for start in ingredient_start):
                    in_ingredient_section = True
                    in_calculate_section = False
                    in_step_section = False
                    continue
                elif any(end in line_stripped for end in ingredient_end):
                    in_ingredient_section = False
                    # 如果结束标记是「计算」，则开启计算区域
                    if any(calc_start in line_stripped for calc_start in calculate_start):
                        in_calculate_section = True
                    # 如果结束标记是「操作」，则开启步骤区域
                    elif any(step_start_str in line_stripped for step_start_str in step_start):
                        in_step_section = True
                    continue

                # 提取食材区域内的内容（纯食材名）
                if in_ingredient_section:
                    if not line_stripped or line_stripped.startswith(('#', '##', '###', '----', '====')) or line_stripped == '---':
                        continue
                    # 清理列表前缀，得到纯食材名
                    clean_line = line_stripped.lstrip('-* 1234567890.一二三四五六七八九十、①②③④⑤⑥⑦⑧⑨⑩★☆●○').strip()
                    if clean_line and clean_line not in ingredients and len(clean_line) > 1:
                        ingredients.append(clean_line)

                # ========== 2. 新增：处理计算区域（提取食材和数量） ==========
                if any(start in line_stripped for start in calculate_start) and not in_ingredient_section:
                    in_calculate_section = True
                    in_step_section = False
                    continue
                elif any(end in line_stripped for end in calculate_end):
                    in_calculate_section = False
                    in_step_section = True
                    continue

                # 提取计算区域内的食材和数量
                if in_calculate_section:
                    if not line_stripped or line_stripped.startswith(('#', '##', '###', '----', '====')) or line_stripped == '---':
                        continue
                    # 清理列表前缀
                    clean_line = line_stripped.lstrip('-* 1234567890.一二三四五六七八九十、①②③④⑤⑥⑦⑧⑨⑩★☆●○').strip()
                    if not clean_line or len(clean_line) <= 1:
                        continue

                    # 分割食材名和数量（适配两种格式："食材名: 数量" 或 "食材名 数量"）
                    if ':' in clean_line:
                        # 按冒号分割（优先，因为冒号是明确的分隔符）
                        parts = [p.strip() for p in clean_line.split(':', 1)]
                    else:
                        # 按第一个空格分割（处理"食材名 数量"格式）
                        space_index = clean_line.find(' ')
                        if space_index == -1:
                            # 没有数量，跳过
                            continue
                        parts = [clean_line[:space_index].strip(), clean_line[space_index:].strip()]

                    if len(parts) == 2 and parts[0] and parts[1]:
                        ing_name = parts[0]
                        ing_quantity = parts[1]
                        # 存入映射表
                        ingredient_quantity_map[ing_name] = ing_quantity

                # ========== 3. 处理步骤区域 ==========
                if any(start in line_stripped for start in step_start) and not in_ingredient_section and not in_calculate_section:
                    in_step_section = True
                    continue
                elif any(end in line_stripped for end in step_end):
                    in_step_section = False
                    continue

                # 提取步骤区域内的内容
                if in_step_section:
                    if not line_stripped or line_stripped.startswith(('#', '##', '###', '----', '====')) or line_stripped == '---':
                        continue
                    clean_line = line_stripped.lstrip('-* 1234567890.一二三四五六七八九十、①②③④⑤⑥⑦⑧⑨⑩★☆●○').strip()
                    # 过滤无效内容
                    if (clean_line and clean_line not in steps and len(clean_line) > 1
                        and not '![' in clean_line
                        and not '](' in clean_line
                        and not '烹饪难度' in clean_line
                        and not '预估难度' in clean_line):
                        steps.append(clean_line)

            # ========== 核心：匹配食材和数量，生成最终的食材列表 ==========
            final_ingredients = []
            for ing in ingredients:
                # 初始化数量为"适量"
                quantity = "适量"
                # 模糊匹配：食材名包含映射表中的键，或映射表中的键包含食材名
                for map_ing in ingredient_quantity_map:
                    if ing in map_ing or map_ing in ing:
                        quantity = ingredient_quantity_map[map_ing]
                        break
                # 拼接成"食材名 数量"的格式（前端可直接显示）
                final_ingredients.append(f"{ing} {quantity}")

            # 如果没有匹配到任何数量，保留原始食材名（兜底）
            if not final_ingredients:
                final_ingredients = ingredients

            # 日志：打印提取结果，便于调试
            logger.info(f"解析菜谱「{recipe_name}」：食材{len(final_ingredients)}条，步骤{len(steps)}条，提取计算数量{len(ingredient_quantity_map)}个")
            return {
                "ingredients": final_ingredients,  # 带数量的食材列表
                "steps": steps,
                "content": content
            }

        except Exception as e:
            logger.error(f"读取菜谱文件失败: {e}", exc_info=True)  # 打印完整异常栈
            return {"ingredients": [], "steps": [], "content": ""}

    # ===================== 新增：菜谱全局搜索方法（修改版） =====================
    def search_recipes(self, query: str) -> List[Dict[str, Any]]:
        """搜索菜谱（遍历所有菜谱数据，模糊匹配名称/描述，不区分大小写）"""
        try:
            # 存储所有菜谱数据的列表
            all_recipes = []

            # 1. 从索引文件读取所有菜谱数据并转换为API格式
            if os.path.exists(self.index_file):
                with open(self.index_file, 'r', encoding='utf-8') as f:
                    recipes_data = json.load(f)

                # 遍历所有菜谱数据，添加rawIngredients/rawSteps
                for i, recipe_data in enumerate(recipes_data):
                    difficulties = ['easy', 'medium', 'hard']
                    image_url = self._process_image_url(recipe_data)
                    detailed_content = self._read_recipe_markdown(recipe_data.get('name', ''))

                    recipe = {
                        "id": f"recipe_{i + 1}",
                        "name": recipe_data.get('name', '未知菜谱'),
                        "description": recipe_data.get('description', '美味可口的经典菜谱'),
                        "category": recipe_data.get('category', '家常菜'),
                        "imageUrl": image_url or f"https://via.placeholder.com/300x200?text={recipe_data.get('name', 'Recipe')}",
                        "cookingTime": recipe_data.get('cooking_time', 30),
                        "prepTime": 15,
                        "servings": 2,
                        "difficulty": random.choice(difficulties),
                        "rating": round(random.uniform(4.0, 5.0), 1),
                        "tags": recipe_data.get('tags', []),
                        "ingredients": [],
                        "rawIngredients": detailed_content.get('ingredients', []),
                        "steps": [],
                        "rawSteps": detailed_content.get('steps', []),
                        "markdownPath": recipe_data.get('file_path', ''),
                        "createdAt": "2024-01-01T00:00:00Z",
                        "updatedAt": "2024-01-01T00:00:00Z"
                    }
                    all_recipes.append(recipe)

            # 2. 如果索引文件为空，补充备用菜谱数据
            if not all_recipes:
                all_recipes = self._get_fallback_recommendations(limit=100)

            # 3. 模糊匹配：名称/描述/标签包含搜索关键词
            query_lower = query.lower()
            matched_recipes = [
                recipe for recipe in all_recipes
                if query_lower in recipe.get('name', '').lower() or
                   query_lower in recipe.get('description', '').lower() or
                   any(query_lower in tag.lower() for tag in recipe.get('tags', []))
            ]

            logger.info(f"搜索关键词「{query}」，匹配到 {len(matched_recipes)} 个菜谱")
            return matched_recipes

        except Exception as e:
            logger.error(f"搜索菜谱失败: {e}")
            return []
    # =================================================================