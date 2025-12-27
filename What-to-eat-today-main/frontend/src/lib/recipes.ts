import { Recipe, normalizeRecipe, safeParseId } from '@/types'

export function safeParseId(id: string | number): string {
  try {
    const str = String(id)
    return decodeURIComponent(str).trim()
  } catch {
    return String(id).trim()
  }
}

// 客户端请求API获取所有菜谱（更新后的版本）
export const getAllRecipes = async (): Promise<Recipe[]> => {
  try {
    console.log('【菜谱API】开始请求菜谱数据...')

    // 使用绝对URL，避免路径问题
    const baseUrl = typeof window !== 'undefined'
      ? window.location.origin  // 客户端
      : 'http://localhost:3000' // 服务端

    const apiUrl = `${baseUrl}/api/recipes`
    console.log('【菜谱API】请求URL:', apiUrl)

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })

    console.log('【菜谱API】响应状态:', response.status, response.statusText)

    if (!response.ok) {
      console.error('【菜谱API】请求失败:', response.status)
      return getFallbackTestRecipes()
    }

    const data = await response.json()
    console.log('【菜谱API】返回数据:', {
      success: data.success,
      count: data.count || 0,
    })

    const rawRecipes = Array.isArray(data.recipes) ? data.recipes : []

    if (rawRecipes.length === 0) {
      console.warn('【菜谱API】返回空数组')
      return getFallbackTestRecipes()
    }

    // 标准化处理
    const normalizedRecipes = rawRecipes.map(recipe => normalizeRecipe(recipe))

    console.log('【菜谱API】成功加载', normalizedRecipes.length, '个菜谱')
    return normalizedRecipes

  } catch (error) {
    console.error('【菜谱API】获取菜谱失败:', error)
    return getFallbackTestRecipes()
  }
};

// 缓存相关配置
let cachedRecipes: Recipe[] = [];
let cacheTimestamp: number = 0;
const CACHE_EXPIRY = 5 * 60 * 1000; // 5分钟缓存

/**
 * 获取缓存的菜谱数据
 */
export const getCachedRecipes = async (forceRefresh: boolean = false): Promise<Recipe[]> => {
  const isCacheExpired = forceRefresh || cachedRecipes.length === 0 || Date.now() - cacheTimestamp > CACHE_EXPIRY;

  if (isCacheExpired) {
    console.log('【缓存】缓存已过期，重新获取数据')
    const newRecipes = await getAllRecipes()

    if (newRecipes.length > 0) {
      cachedRecipes = newRecipes
      cacheTimestamp = Date.now()
      console.log(`【缓存】已缓存 ${cachedRecipes.length} 个菜谱`)
    } else {
      console.log('【缓存】获取到空数据，使用测试数据回退')
      // 如果获取不到数据，使用测试数据
      cachedRecipes = getFallbackTestRecipes()
    }
  } else {
    console.log(`【缓存】使用缓存中的 ${cachedRecipes.length} 个菜谱`)
  }

  return [...cachedRecipes];
};

/**
 * 根据ID获取单个菜谱
 */
 export const getRecipeById = async (
  recipeId: string | number
): Promise<Recipe | null> => {
  try {
    const id = encodeURIComponent(String(recipeId))
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'http://localhost:3000'

    const res = await fetch(`${baseUrl}/api/recipes/${id}`)

    if (!res.ok) {
      console.warn('❌ 详情API请求失败:', res.status)
      return null
    }

    const data = await res.json()

    if (!data.success || !data.recipe) {
      console.warn('❌ 详情API返回空数据')
      return null
    }

    console.log('✅ 详情API返回 recipe:', data.recipe)
    return data.recipe
  } catch (e) {
    console.error('❌ getRecipeById 出错:', e)
    return null
  }
}

// export const getRecipeById = async (recipeId: string | number): Promise<Recipe | null> => {
//   try {
//     console.log('🔍 【getRecipeById】开始查找菜谱')
//
//     // ⭐⭐⭐ 关键修复：URL 解码 ⭐⭐⭐
//     const decodedId =
//       typeof recipeId === 'string'
//         ? decodeURIComponent(recipeId)
//         : String(recipeId)
//
//     console.log('传入ID:', recipeId)
//     console.log('解码后ID:', decodedId)
//
//     console.log('传入的ID:', recipeId, '类型:', typeof recipeId)
//
//     const recipes = await getCachedRecipes()
//     console.log('菜谱缓存数量:', recipes.length)
//
//     if (recipes.length === 0) {
//       console.warn('⚠️ 缓存中没有菜谱')
//       return null
//     }
//
//
//
//     const targetId = safeParseId(decodedId)
//     console.log('处理后的目标ID:', targetId)
//
//     // 方法1：精确匹配
//     console.log('🔍 尝试精确匹配...')
//     let foundRecipe = recipes.find(recipe => safeParseId(recipe.id) === targetId)
//
//     if (foundRecipe) {
//       console.log(`✅ 精确匹配找到菜谱: "${foundRecipe.name}" (ID: ${foundRecipe.id})`)
//       return foundRecipe
//     }
//
//     // 方法2：数字ID匹配（处理"1"和1的情况）
//     console.log('🔍 尝试数字ID匹配...')
//     const targetIdNum = parseInt(targetId)
//     if (!isNaN(targetIdNum)) {
//       foundRecipe = recipes.find(recipe => {
//         const recipeIdNum = parseInt(safeParseId(recipe.id))
//         return !isNaN(recipeIdNum) && recipeIdNum === targetIdNum
//       })
//
//       if (foundRecipe) {
//         console.log(`✅ 数字ID匹配找到菜谱: "${foundRecipe.name}" (ID: ${foundRecipe.id})`)
//         return foundRecipe
//       }
//     }
//
//     // 方法3：包含匹配
//     console.log('🔍 尝试包含匹配...')
//     foundRecipe = recipes.find(recipe => {
//       const recipeIdStr = safeParseId(recipe.id)
//       return recipeIdStr.includes(targetId) || targetId.includes(recipeIdStr)
//     })
//
//     if (foundRecipe) {
//       console.log(`✅ 包含匹配找到菜谱: "${foundRecipe.name}" (ID: ${foundRecipe.id})`)
//       return foundRecipe
//     }
//
//     // 方法4：名称匹配（最后一招）
//     console.log('🔍 尝试名称匹配...')
//     foundRecipe = recipes.find(recipe =>
//       recipe.name && recipe.name.toLowerCase().includes(targetId.toLowerCase())
//     )
//
//     if (foundRecipe) {
//       console.log(`✅ 名称匹配找到菜谱: "${foundRecipe.name}" (ID: ${foundRecipe.id})`)
//       return foundRecipe
//     }
//
//     console.log('❌ 所有匹配方法都失败')
//     console.log('前10个菜谱ID和名称:')
//     recipes.slice(0, 10).forEach((recipe, i) => {
//       console.log(`  ${i+1}. ID: "${recipe.id}" | 名称: "${recipe.name}"`)
//     })
//
//     return null
//
//   } catch (error) {
//     console.error('❌ getRecipeById错误:', error)
//     return null
//   }
// };

/**
 * 获取收藏的菜谱列表
 */
export const getFavoriteRecipes = async (favoriteRecipeIds: string[]): Promise<Recipe[]> => {
  const recipes = await getCachedRecipes();
  const validFavoriteIds = favoriteRecipeIds.map((id) => safeParseId(id)).filter((id) => id.length > 0);
  return recipes.filter((recipe) => validFavoriteIds.includes(safeParseId(recipe.id)));
};

/**
 * 回退测试数据
 */
function getFallbackTestRecipes(): Recipe[] {
  console.log('【回退数据】使用测试数据')
  return [
    {
      id: "1",
      name: "土豆炖排骨",
      description: "家常硬菜，软烂入味",
      category: "家常菜",
      difficulty: "medium",
      cookingTime: 45,
      prepTime: 10,
      servings: 2,
      ingredients: [],
      steps: [],
      tags: ["家常菜", "硬菜"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "2",
      name: "番茄炒蛋",
      description: "国民家常菜，新手必学",
      category: "家常菜",
      difficulty: "easy",
      cookingTime: 10,
      prepTime: 5,
      servings: 2,
      ingredients: [],
      steps: [],
      tags: ["家常菜", "新手"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "3",
      name: "黑椒牛柳",
      description: "下饭神器，简单易做",
      category: "家常菜",
      difficulty: "easy",
      cookingTime: 15,
      prepTime: 5,
      servings: 2,
      ingredients: [],
      steps: [],
      tags: ["家常菜", "快手"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}