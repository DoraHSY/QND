// /src/hooks/useRecipes.ts
import { useCallback, useState } from 'react'
import { useAppStore } from '@/store'
import { Recipe, SearchFilters } from '@/types'

export const useRecipes = () => {
  const {
    recipes,
    user,
    setCurrentRecipe,
    setSearchResults,
    addRecentRecipe,
    setRecipesLoading,
    addFavorite,
    removeFavorite,
    addRating,
    addToast
  } = useAppStore()

  const [searchQuery, setSearchQuery] = useState('')
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({})

  // 获取推荐菜谱
  const getRecommendations = useCallback(async () => {
    setRecipesLoading(true)

    try {
      console.log('【hooks】开始获取推荐菜谱...')

      const response = await fetch('/api/recommendations')

      if (!response.ok) {
        throw new Error(`API返回错误: ${response.status}`)
      }

      const data = await response.json()
      console.log('【hooks】推荐API返回:', data)

      if (data.success && data.recipes) {
        console.log('【hooks】成功获取', data.recipes.length, '个推荐菜谱')
        return data.recipes
      } else {
        throw new Error(data.message || '获取推荐失败')
      }
    } catch (error) {
      console.error('【hooks错误】获取推荐失败:', error)
      addToast({
        type: 'error',
        title: '获取推荐失败',
        message: '无法加载推荐菜谱，请稍后重试',
        duration: 3000
      })
      return []  // 返回空数组而不是抛出错误
    } finally {
      setRecipesLoading(false)
    }
  }, [setRecipesLoading, addToast])

  // 搜索菜谱
  const searchRecipes = useCallback(async (
    query: string,
    filters?: SearchFilters,
    page = 1
  ) => {
    if (!query.trim() && !filters) return

    setRecipesLoading(true)
    setSearchQuery(query)
    setSearchFilters(filters || {})

    try {
      const response = await fetch(`/api/recipes?search=${encodeURIComponent(query)}&page=${page}`)

      if (response.ok) {
        const data = await response.json()
        if (data.success && data.recipes) {
          setSearchResults(data.recipes)
        }
      } else {
        console.warn('搜索API返回错误状态')
      }
    } catch (error) {
      console.error('搜索菜谱失败:', error)
    } finally {
      setRecipesLoading(false)
    }
  }, [setRecipesLoading, setSearchResults, setSearchQuery, setSearchFilters])

  // 获取菜谱详情
  const getRecipeDetails = useCallback(async (recipeId: string) => {
    setRecipesLoading(true)

    try {
      // 🔴 错误的（单数）：
      // const response = await fetch(`/api/recipe/${recipeId}`)

      // ✅ 修改为（复数）：
      const response = await fetch(`/api/recipes/${recipeId}`)

      if (response.ok) {
        const data = await response.json()
        if (data.success && data.recipe) {
          const recipe = data.recipe
          setCurrentRecipe(recipe)
          addRecentRecipe(recipe)
          return recipe
        }
      }
      return null
    } catch (error) {
      console.error('获取菜谱详情失败:', error)
      return null
    } finally {
      setRecipesLoading(false)
    }
  }, [setRecipesLoading, setCurrentRecipe, addRecentRecipe])

  // 切换收藏状态
  const toggleFavorite = useCallback(async (recipeId: string) => {
    const isFavorited = user.favorites.some(f => f.recipeId === recipeId)

    try {
      if (isFavorited) {
        removeFavorite(recipeId)
        addToast({
          type: 'info',
          title: '已取消收藏',
          duration: 2000
        })
      } else {
        addFavorite(recipeId)
        addToast({
          type: 'success',
          title: '已添加收藏',
          duration: 2000
        })
      }
    } catch (error) {
      console.error('收藏操作失败:', error)
      addToast({
        type: 'error',
        title: isFavorited ? '取消收藏失败' : '收藏失败',
        message: '请稍后重试',
        duration: 5000
      })
    }
  }, [user.favorites, addFavorite, removeFavorite, addToast])

  // 检查是否已收藏
  const isFavorited = useCallback((recipeId: string) => {
    return user.favorites.some(f => f.recipeId === recipeId)
  }, [user.favorites])

  return {
    // 状态
    currentRecipe: recipes.currentRecipe,
    searchResults: recipes.searchResults,
    recentRecipes: recipes.recentRecipes,
    isLoading: recipes.isLoading,
    searchQuery,
    searchFilters,

    // 方法
    searchRecipes,
    getRecipeDetails,
    getRecommendations,
    toggleFavorite,
    isFavorited,
    
    // 设置器
    setSearchQuery,
    setSearchFilters
  }
}