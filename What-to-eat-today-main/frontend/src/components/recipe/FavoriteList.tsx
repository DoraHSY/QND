// src/components/recipe/FavoriteList.tsx
'use client'
import React from 'react'
import { useAppStore } from '@/store/useAppStore'
import { Card } from '@/components/ui'
import RecipeCard from './RecipeCard'
import { Recipe } from '@/types'

// 假设你有获取所有菜谱的Hook（如果没有，可从store或API获取）
import { useRecipes } from '@/hooks/useRecipes'

const FavoriteList: React.FC = () => {
  // 从全局store获取收藏的菜谱ID
  const favoriteRecipeIds = useAppStore(state =>
    state.user.favorites.map(fav => fav.recipeId)
  )

  // 获取所有菜谱数据
  const { allRecipes } = useRecipes()

  // 筛选已收藏的菜谱
  const favoriteRecipes = (allRecipes || []).filter((recipe: Recipe) =>
    favoriteRecipeIds.includes(recipe.id)
  )

  return (
    <Card variant="glass" className="p-4">
      <h2 className="text-lg font-bold mb-4">我的收藏</h2>

      {favoriteRecipes.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>暂无收藏的菜谱</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favoriteRecipes.map((recipe: Recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              onSelect={() => {
                // 点击收藏的菜谱，可跳转到详情页（根据你的路由逻辑实现）
                console.log('打开菜谱详情：', recipe.id)
              }}
            />
          ))}
        </div>
      )}
    </Card>
  )
}

export default FavoriteList