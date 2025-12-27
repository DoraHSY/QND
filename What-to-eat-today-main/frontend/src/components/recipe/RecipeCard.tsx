'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { Clock, Users, ChefHat, Heart } from 'lucide-react'
import { Recipe } from '@/types'
// 保留原有导入路径（现在 card.tsx 支持命名导出了）
import { Card } from '@/components/ui'
import { useAppStore } from '@/store/useAppStore'

interface RecipeCardProps {
  recipe: Recipe
  onSelect?: (recipe: Recipe) => void
  onFavorite?: (recipeId: string) => void
  isFavorited?: boolean
  className?: string
  useGlobalStore?: boolean
}

const RecipeCard: React.FC<RecipeCardProps> = ({
  recipe,
  onSelect,
  onFavorite,
  isFavorited: propsIsFavorited,
  className = '',
  useGlobalStore = true,
}) => {
  const globalIsFavorited = useAppStore((state) => state.isRecipeFavorited(recipe.id))
  const globalToggleFavorite = useAppStore((state) => state.toggleFavorite)
  const isFavorited = useGlobalStore ? globalIsFavorited : propsIsFavorited ?? false

  const handleFavorite = (e: React.MouseEvent, recipeId: string) => {
    e.stopPropagation()
    useGlobalStore ? globalToggleFavorite(recipeId) : onFavorite?.(recipeId)
  }

  const extractNumber = (value: any): number => {
    if (typeof value === 'number') return value
    if (typeof value === 'string') {
      const numMatch = value.match(/\d+/)
      return numMatch ? Number(numMatch[0]) : 0
    }
    return 0
  }

  const validDifficulties = ['easy', 'medium', 'hard'] as const
  const difficulty = validDifficulties.includes(recipe.difficulty as any)
    ? (recipe.difficulty as typeof validDifficulties[number])
    : 'medium'

  const difficultyColors = {
    easy: 'text-green-600 bg-green-100',
    medium: 'text-yellow-600 bg-yellow-100',
    hard: 'text-red-600 bg-red-100',
  } as const

  const difficultyLabels = {
    easy: '简单',
    medium: '中等',
    hard: '困难',
  } as const

  return (
    <Card
      variant="glass"
      hover
      onClick={() => onSelect?.(recipe)}
      className={`overflow-hidden ${className} cursor-pointer`}
      style={{ userSelect: 'none' }}
    >
      <div className="relative h-48 bg-gradient-to-br from-blue-100 to-purple-100">
        {recipe.imageUrl && (
          <img
            src={recipe.imageUrl}
            alt={recipe.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              // 修复：直接隐藏图片，让备用图标显示
              e.currentTarget.style.display = 'none'
            }}
          />
        )}
        {/* 备用图标始终显示，但图片存在时隐藏 */}
        <div className="w-full h-full absolute inset-0 flex items-center justify-center">
          <ChefHat className="w-16 h-16 text-gray-400" />
        </div>

        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={(e) => handleFavorite(e, recipe.id)}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors z-10"
          aria-label={isFavorited ? "取消收藏" : "收藏菜谱"}
          title={isFavorited ? "取消收藏" : "收藏菜谱"}
        >
          <Heart
            className={`w-5 h-5 transition-colors ${
              isFavorited ? 'text-red-500 fill-red-500' : 'text-white hover:text-red-200'
            }`}
          />
        </motion.button>

        <div className="absolute top-3 left-3 z-10">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${difficultyColors[difficulty]}`}>
            {difficultyLabels[difficulty]}
          </span>
        </div>
      </div>

      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          {recipe.name || '未知菜谱'}
        </h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
          {recipe.description || '暂无描述'}
        </p>

        <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>{extractNumber(recipe.cookingTime) + extractNumber(recipe.prepTime)}分钟</span>
            </div>
            <div className="flex items-center space-x-1">
              <Users className="w-4 h-4" />
              <span>{recipe.servings || 1}人份</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(recipe.tags || []).slice(0, 3).map((tag, index) => (
            <span key={`${tag}-${index}`} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
              {tag}
            </span>
          ))}
          {((recipe.tags || []).length > 3) && (
            <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
              +{(recipe.tags || []).length - 3}
            </span>
          )}
        </div>
      </div>
    </Card>
  )
}

export default React.memo(RecipeCard)