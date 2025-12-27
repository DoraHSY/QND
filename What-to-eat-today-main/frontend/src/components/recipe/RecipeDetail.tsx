// src/components/recipe/RecipeDetail.tsx
'use client'
import React from 'react'
import { Heart, Clock, Users } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { Card, Button } from '@/components/ui'
import IngredientList from './IngredientList'
import CookingSteps from './CookingSteps'
import { Recipe } from '@/types'

interface RecipeDetailProps {
  recipe: Recipe
  onStartCooking?: () => void
}

const RecipeDetail: React.FC<RecipeDetailProps> = ({ recipe, onStartCooking }) => {
  // 关联全局收藏状态
  const isFavorited = useAppStore(state => state.isRecipeFavorited(recipe.id))
  const toggleFavorite = useAppStore(state => state.toggleFavorite)

  // 计算总耗时
  const totalTime = (recipe.cookingTime || 0) + (recipe.prepTime || 0)

  return (
    <Card variant="glass" className="p-6 max-w-4xl mx-auto">
      {/* 头部区域：标题+收藏+基础信息 */}
      <div className="flex flex-col md:flex-row gap-6 mb-6">
        {/* 菜谱图片 */}
        <div className="relative w-full md:w-1/3 h-64 rounded-lg overflow-hidden">
          <img
            src={recipe.imageUrl || '/placeholder-recipe.jpg'}
            alt={recipe.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* 信息区域 */}
        <div className="flex-1">
          <div className="flex justify-between items-start mb-4">
            <h1 className="text-2xl font-bold">{recipe.name}</h1>
            {/* 收藏按钮 */}
            <Button
              variant="ghost"
              onClick={() => toggleFavorite(recipe.id)}
              className="flex items-center gap-1"
            >
              <Heart
                className={`w-5 h-5 ${isFavorited ? 'fill-red-500 text-red-500' : ''}`}
              />
              {isFavorited ? '已收藏' : '收藏'}
            </Button>
          </div>

          <p className="text-gray-600 mb-4">{recipe.description}</p>

          {/* 基础统计 */}
          <div className="flex gap-4 mb-4">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>{totalTime}分钟</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{recipe.servings || 2}人份</span>
            </div>
            <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-700">
              {recipe.difficulty === 'easy' ? '简单' : recipe.difficulty === 'hard' ? '困难' : '中等'}
            </span>
          </div>

          {/* 开始烹饪按钮 */}
          <Button onClick={onStartCooking} className="mt-2">
            开始烹饪
          </Button>
        </div>
      </div>

      {/* 标签区域 */}
      {recipe.tags && recipe.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {recipe.tags.map((tag, i) => (
            <span
              key={i}
              className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-700"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* 食材清单 */}
      <IngredientList ingredients={recipe.rawIngredients || []} />

      {/* 烹饪步骤 */}
      <CookingSteps steps={recipe.rawSteps || []} />
    </Card>
  )
}

export default RecipeDetail