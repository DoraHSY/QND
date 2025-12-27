// /app/api/recipes/route.ts
import { NextResponse } from 'next/server'
import fs from 'fs-extra'
import path from 'path'
import { Recipe } from '@/types'

// 真实菜谱根目录
const REAL_DISHES_PATH = path.join(process.cwd(), '..', 'data', 'dishes')

export async function GET() {
  try {
    const allRecipes: Recipe[] = []

    console.log('【菜谱列表API】读取路径：', REAL_DISHES_PATH)

    if (!(await fs.pathExists(REAL_DISHES_PATH))) {
      return NextResponse.json(
        { success: false, recipes: [], count: 0, error: '菜谱目录不存在' },
        { status: 500 }
      )
    }

    const categories = await fs.readdir(REAL_DISHES_PATH)

    for (const category of categories) {
      const categoryPath = path.join(REAL_DISHES_PATH, category)
      const stat = await fs.stat(categoryPath)
      if (!stat.isDirectory()) continue

      const items = await fs.readdir(categoryPath, { withFileTypes: true })

      for (const item of items) {
        try {
          // ✅ 文件夹菜谱
          if (item.isDirectory()) {
            const recipe = await parseRecipeFolder(
              item.name,
              category,
              categoryPath
            )
            if (recipe) allRecipes.push(recipe)
          }

          // ✅ 单 md / txt 菜谱
          if (
            item.isFile() &&
            (item.name.endsWith('.md') || item.name.endsWith('.txt'))
          ) {
            const recipe = await parseRecipeFile(
              item.name,
              category,
              categoryPath
            )
            if (recipe) allRecipes.push(recipe)
          }
        } catch (err) {
          console.error(`解析失败 ${category}/${item.name}`, err)
        }
      }
    }

    return NextResponse.json({
      success: true,
      recipes: allRecipes,
      count: allRecipes.length
    })
  } catch (error) {
    console.error('菜谱API异常', error)
    return NextResponse.json(
      { success: false, recipes: [], count: 0 },
      { status: 500 }
    )
  }
}

/* ------------------ 文件夹菜谱 ------------------ */
async function parseRecipeFolder(
  folderName: string,
  category: string,
  categoryPath: string
): Promise<Recipe | null> {
  const folderPath = path.join(categoryPath, folderName)

  const candidates = [
    `${folderName}.md`,
    'recipe.md',
    'index.md',
    '菜谱.md'
  ]

  for (const file of candidates) {
    const filePath = path.join(folderPath, file)
    if (await fs.pathExists(filePath)) {
      const content = await fs.readFile(filePath, 'utf8')
      return parseRecipeContent(content, folderName, category)
    }
  }

  return null
}

/* ------------------ 单 md 菜谱 ------------------ */
async function parseRecipeFile(
  fileName: string,
  category: string,
  categoryPath: string
): Promise<Recipe | null> {
  const filePath = path.join(categoryPath, fileName)
  const content = await fs.readFile(filePath, 'utf8')
  const name = fileName.replace(/\.(md|txt)$/, '')
  return parseRecipeContent(content, name, category)
}

/* ------------------ 公共解析 ------------------ */
function parseRecipeContent(
  content: string,
  name: string,
  category: string
): Recipe {
  return {
    id: `${category}-${name}`,
    name,
    description: `${name}，美味的${category}菜`,
    category,
    difficulty: 'medium',
    cookingTime: 30,
    prepTime: 10,
    servings: 2,
    ingredients: [],
    steps: [],
    tips: [],
    tags: [category],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    imageUrl: '' // ✅ 单 md / 无图统一为空
  }
}
