// // /app/api/recommendations/route.ts
// import { NextResponse } from 'next/server'
//
// export async function GET() {
//   try {
//     console.log('✅ 【推荐API】被调用，返回推荐菜谱')
//
//     const recommendedRecipes = [
//       {
//         id: "1",
//         name: "土豆炖排骨",
//         description: "家常硬菜，软烂入味",
//         category: "家常菜",
//         difficulty: "medium",
//         cookingTime: 45,
//         prepTime: 10,
//         servings: 2,
//         ingredients: [],
//         steps: [],
//         tags: ["家常菜", "硬菜"],
//         createdAt: new Date().toISOString(),
//         updatedAt: new Date().toISOString(),
//       },
//       {
//         id: "2",
//         name: "番茄炒蛋",
//         description: "国民家常菜，新手必学",
//         category: "家常菜",
//         difficulty: "easy",
//         cookingTime: 10,
//         prepTime: 5,
//         servings: 2,
//         ingredients: [],
//         steps: [],
//         tags: ["家常菜", "新手"],
//         createdAt: new Date().toISOString(),
//         updatedAt: new Date().toISOString(),
//       },
//       {
//         id: "3",
//         name: "黑椒牛柳",
//         description: "下饭神器，简单易做",
//         category: "家常菜",
//         difficulty: "easy",
//         cookingTime: 15,
//         prepTime: 5,
//         servings: 2,
//         ingredients: [],
//         steps: [],
//         tags: ["家常菜", "快手"],
//         createdAt: new Date().toISOString(),
//         updatedAt: new Date().toISOString(),
//       }
//     ]
//
//     // 明确返回200状态码
//     return NextResponse.json({
//       success: true,
//       recipes: recommendedRecipes,
//       count: recommendedRecipes.length
//     }, { status: 200 })  // 明确指定状态码
//
//   } catch (error) {
//     console.error('❌ 【推荐API错误】', error)
//
//     // 错误时也返回200，但success为false
//     return NextResponse.json({
//       success: false,
//       recipes: [],
//       count: 0,
//       error: error instanceof Error ? error.message : '未知错误'
//     }, { status: 200 })  // 错误时也返回200
//   }
// }

import { NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs-extra'
import { Recipe } from '@/types'

// 真实菜谱路径（和 recipes API 保持一致）
const REAL_DISHES_PATH = path.join(process.cwd(), '..', 'data', 'dishes')

// 简单工具：随机打乱数组
function shuffle<T>(arr: T[]) {
  return arr.sort(() => Math.random() - 0.5)
}

export async function GET() {
  try {
    console.log('✅ 【推荐API】读取真实菜谱生成推荐')

    const allRecipes: Recipe[] = []

    const categories = [
      'aquatic', 'condiment', 'breakfast', 'dessert', 'drink',
      'meat_dish', 'semi-finished', 'soup', 'staple', 'vegetable_dish'
    ]

    // 只做“轻量版”扫描：不解析 md，只拿文件夹名当推荐
    for (const category of categories) {
      const categoryPath = path.join(REAL_DISHES_PATH, category)
      if (!await fs.pathExists(categoryPath)) continue

      const items = await fs.readdir(categoryPath, { withFileTypes: true })

      for (const item of items) {
        if (item.isDirectory()) {
          allRecipes.push({
            id: `${category}-${item.name}`,
            name: item.name,
            description: `${item.name}，精选推荐菜谱`,
            category,
            difficulty: 'medium',
            cookingTime: 30,
            prepTime: 10,
            servings: 2,
            ingredients: [],
            steps: [],
            tags: [category],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })
        }
      }
    }

    if (allRecipes.length === 0) {
      console.warn('⚠️ 推荐API未获取到真实菜谱')
      return NextResponse.json({
        success: true,
        recipes: [],
        count: 0
      })
    }

    // 🎯 随机推荐 6 个真实菜谱
    const recommended = shuffle(allRecipes).slice(0, 6)

    console.log(`✅ 【推荐API】返回 ${recommended.length} 个真实菜谱`)

    return NextResponse.json({
      success: true,
      recipes: recommended,
      count: recommended.length
    })

  } catch (error) {
    console.error('❌ 【推荐API错误】', error)
    return NextResponse.json({
      success: false,
      recipes: [],
      count: 0,
      error: error instanceof Error ? error.message : '未知错误'
    })
  }
}
