'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Clock, Users, ChefHat, Heart, ChevronLeft,
  Share2, Bookmark, Star, Timer, AlertCircle,
  CheckCircle, Flame, Carrot, ShoppingCart, Utensils,
  Thermometer, ChefHat as ChefIcon
} from 'lucide-react'

import { Button, Card } from '@/components/ui'
import { Recipe, normalizeRecipe } from '@/types'
import { useAppStore } from '@/store/useAppStore'
import { getRecipeById } from '@/lib/recipes'

export default function RecipeDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toggleFavorite, isRecipeFavorited } = useAppStore()

  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'ingredients' | 'steps' | 'tips'>('ingredients')
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set())
  const [isCookingMode, setIsCookingMode] = useState(false)

  const dishId = params.id as string

  useEffect(() => {
    const loadRecipe = async () => {
      setIsLoading(true)
      try {
        const recipeData = await getRecipeById(dishId)
        if (recipeData) {
          console.log('【详情页】加载的菜谱数据：', recipeData)
          setRecipe(normalizeRecipe(recipeData))
        } else {
          console.log('【详情页】未找到菜谱：', dishId)
          setRecipe(null)
        }
      } catch (error) {
        console.error('加载菜谱失败：', error)
        setRecipe(null)
      } finally {
        setIsLoading(false)
      }
    }

    if (dishId) {
      loadRecipe()
    }
  }, [dishId])

  // 通用烹饪小贴士
  const commonTips = [
    '确保所有食材新鲜，特别是海鲜类食材',
    '烹饪前准备好所有食材，节省时间',
    '根据个人口味调整调料用量',
    '使用计时器确保烹饪时间准确',
    '注意火候控制，避免烧焦',
  ]

  // 来自接口 / Markdown 的附加内容
  const recipeTips = recipe?.tips ?? []

  // 合并后的最终小贴士
  const allTips = [...commonTips, ...recipeTips]

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <div className="flex justify-center space-x-2 mb-4">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
              <p className="text-gray-600">正在加载菜谱...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!recipe) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Card variant="glass" className="p-12 text-center">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              菜谱未找到
            </h3>
            <p className="text-gray-600 mb-6">
              抱歉，没有找到对应的菜谱信息。
            </p>
            <div className="flex justify-center space-x-4">
              <Button
                variant="primary"
                onClick={() => router.push('/dishes')}
              >
                返回美食大全
              </Button>
              <Button
                variant="ghost"
                onClick={() => router.push('/')}
              >
                返回首页
              </Button>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  const isFavorited = isRecipeFavorited(recipe.id)

  // 提取中文难度显示
  const getDifficultyChinese = (difficulty: string) => {
    switch(difficulty) {
      case 'easy': return '简单'
      case 'medium': return '中等'
      case 'hard': return '困难'
      default: return '中等'
    }
  }

  // 提取中文分类显示
  const getCategoryChinese = (category: string) => {
    const categoryMap: Record<string, string> = {
      'aquatic': '水产',
      'condiment': '调味品',
      'breakfast': '早餐',
      'dessert': '甜点',
      'drink': '饮品',
      'meat_dish': '肉类',
      'semi-finished': '半成品',
      'soup': '汤类',
      'staple': '主食',
      'vegetable_dish': '蔬菜',
    }
    return categoryMap[category] || category
  }

  const handleStartCooking = () => {
    // 进入烹饪模式
    setIsCookingMode(true)

    // 切到步骤 Tab
    setActiveTab('steps')

    // 滚动到步骤区域
    setTimeout(() => {
      const el = document.getElementById('cooking-steps')
      el?.scrollIntoView({ behavior: 'smooth' })
    }, 0)
  }

  const handleStopCooking = () => {
    setIsCookingMode(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* 头部导航 */}
      <nav className="bg-white/80 backdrop-blur-sm border-b border-gray-200/20 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.back()}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                返回
              </Button>
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <ChefHat className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600">
                菜谱详情
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleFavorite(recipe.id)}
              >
                <Heart className={`w-4 h-4 mr-2 ${isFavorited ? 'fill-red-500 text-red-500' : ''}`} />
                {isFavorited ? '已收藏' : '收藏'}
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 菜谱头部信息 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* 菜谱图片 */}
            <div className="lg:col-span-2">
              <Card variant="glass" className="overflow-hidden h-full">
                <div className="relative h-64 md:h-96 bg-gradient-to-br from-blue-100 to-purple-100">
                  {recipe.imageUrl ? (
                    <img
                      src={recipe.imageUrl}
                      alt={recipe.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : null}
                  {!recipe.imageUrl && (
                    <div className="w-full h-full flex items-center justify-center">
                      <ChefIcon className="w-24 h-24 text-gray-300" />
                    </div>
                  )}

                  {/* 难度标签 */}
                  <div className="absolute top-4 left-4 flex space-x-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      recipe.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                      recipe.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {getDifficultyChinese(recipe.difficulty)}
                    </span>
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                      {getCategoryChinese(recipe.category)}
                    </span>
                  </div>
                </div>
              </Card>
            </div>

            {/* 菜谱基本信息 */}
            <div>
              <Card variant="glass" className="p-6 h-full">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                  {recipe.name}
                </h1>

                <p className="text-gray-600 mb-6 leading-relaxed">
                  {recipe.description || '这道菜还没有详细描述。'}
                </p>

                {/* 基本信息卡片 */}
                <div className="space-y-4 mb-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-gray-600">
                      <Clock className="w-4 h-4" />
                      <span>烹饪时间</span>
                    </div>
                    <span className="font-semibold">{recipe.cookingTime || 30}分钟</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-gray-600">
                      <Thermometer className="w-4 h-4" />
                      <span>准备时间</span>
                    </div>
                    <span className="font-semibold">{recipe.prepTime || 10}分钟</span>
                  </div>

                  {recipe.rating && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-gray-600">
                        <Star className="w-4 h-4" />
                        <span>评分</span>
                      </div>
                      <div className="flex items-center">
                        <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                        <span className="ml-1 font-semibold">{recipe.rating.toFixed(1)}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* 操作按钮 */}
                <div className="space-y-3">
                  <Button
                    variant="primary"
                    className="w-full"
                    icon={<Utensils className="w-4 h-4" />}
                    onClick={handleStartCooking}
                  >
                    开始烹饪
                  </Button>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="ghost"
                      onClick={() => toggleFavorite(recipe.id)}
                    >
                      <Heart className={`w-4 h-4 mr-2 ${isFavorited ? 'fill-red-500 text-red-500' : ''}`} />
                      {isFavorited ? '取消收藏' : '收藏'}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        if (navigator.share) {
                          navigator.share({
                            title: recipe.name,
                            text: recipe.description,
                            url: window.location.href
                          })
                        } else {
                          navigator.clipboard.writeText(window.location.href)
                          alert('链接已复制，可以分享给好友啦')
                        }
                      }}
                    >
                      <Share2 className="w-4 h-4 mr-2" />
                      分享
                    </Button>
                  </div>
                </div>

                {/* 标签 */}
                {recipe.tags && recipe.tags.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">标签</h4>
                    <div className="flex flex-wrap gap-2">
                      {recipe.tags.slice(0, 5).map(tag => (
                        <span
                          key={tag}
                          className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            </div>
          </div>
        </motion.div>

        {/* 主要内容区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左侧：食材和步骤 */}
          <div className="lg:col-span-2">
            {/* 标签切换 */}
            <div className="mb-6">
              <div className="flex space-x-4 border-b border-gray-200">
                {(['ingredients', 'steps', 'tips'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                      activeTab === tab
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {tab === 'ingredients' ? (
                      <span className="flex items-center">
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        食材清单
                      </span>
                    ) : tab === 'steps' ? (
                      <span className="flex items-center">
                        <ChefHat className="w-4 h-4 mr-2" />
                        烹饪步骤
                      </span>
                    ) : (
                      <span className="flex items-center">
                        <AlertCircle className="w-4 h-4 mr-2" />
                        小贴士
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* 烹饪模式提示 */}
            {isCookingMode && (
              <Card className="mb-4 border border-blue-200 bg-blue-50">
                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center text-blue-700 font-medium">
                    <Flame className="w-4 h-4 mr-2" />
                    正在烹饪中
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleStopCooking}
                  >
                    结束烹饪
                  </Button>
                </div>
              </Card>
            )}

            {/* 食材列表 */}
            {activeTab === 'ingredients' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                {recipe.ingredients && recipe.ingredients.length > 0 ? (
                  recipe.ingredients.map((ingredient, index) => (
                    <motion.div
                      key={ingredient.id || index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card variant="glass" hover>
                        <div className="p-4 flex items-center justify-between">
                          <div className="flex items-center">
                            <Carrot className="w-5 h-5 text-orange-500 mr-3" />
                            <div>
                              <h4 className="font-medium text-gray-900">
                                {ingredient.name || '未命名食材'}
                              </h4>
                              {ingredient.category && (
                                <p className="text-sm text-gray-500">
                                  {ingredient.category}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="font-medium text-gray-900">
                              {ingredient.amount || '适量'} {ingredient.unit || ''}
                            </p>
                            {ingredient.isOptional && (
                              <span className="text-xs text-gray-400">(可选)</span>
                            )}
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))
                ) : (
                  <Card variant="glass" className="p-8 text-center">
                    <Carrot className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">暂无食材信息</p>
                  </Card>
                )}
              </motion.div>
            )}

            {/* 烹饪步骤 */}
            {activeTab === 'steps' && (
              <motion.div
                id="cooking-steps"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                {recipe.steps && recipe.steps.length > 0 ? (
                  recipe.steps.map((step, index) => {
                    const stepId = step.id || `step-${index}`
                    const isCompleted = completedSteps.has(stepId)

                    return (
                      <motion.div
                        key={stepId}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <Card variant="glass" hover>
                          <div className="p-6">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center">
                                <button
                                  onClick={() => {
                                    const newSet = new Set(completedSteps)
                                    if (isCompleted) {
                                      newSet.delete(stepId)
                                    } else {
                                      newSet.add(stepId)
                                    }
                                    setCompletedSteps(newSet)
                                  }}
                                  className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 cursor-pointer transition-colors ${
                                    isCompleted
                                      ? 'bg-green-100 text-green-600 hover:bg-green-200'
                                      : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <CheckCircle className="w-4 h-4" />
                                  ) : (
                                    <span className="font-medium">{step.stepNumber || index + 1}</span>
                                  )}
                                </button>
                                <h3 className="text-lg font-semibold text-gray-900">
                                  {step.title || `步骤 ${step.stepNumber || index + 1}`}
                                </h3>
                              </div>

                              {step.duration && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                >
                                  <Timer className="w-4 h-4 mr-1" />
                                  {step.duration}分钟
                                </Button>
                              )}
                            </div>

                            <p className="text-gray-700 leading-relaxed mb-4">
                              {step.description || '暂无步骤说明'}
                            </p>

                            {step.tips && step.tips.length > 0 && (
                              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
                                <div className="flex">
                                  <AlertCircle className="w-5 h-5 text-yellow-500 mr-2 flex-shrink-0" />
                                  <div>
                                    <p className="font-medium text-yellow-800">小贴士</p>
                                    <ul className="mt-1 text-yellow-700 text-sm">
                                      {step.tips.map((tip, tipIndex) => (
                                        <li key={tipIndex} className="mb-1">• {tip}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </Card>
                      </motion.div>
                    )
                  })
                ) : (
                  <Card variant="glass" className="p-8 text-center">
                    <ChefHat className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">暂无烹饪步骤</p>
                  </Card>
                )}
              </motion.div>
            )}

            {/* 小贴士 */}
            {activeTab === 'tips' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                <Card variant="glass">
                  <div className="p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">烹饪小贴士</h3>
                    <ul className="space-y-3 text-gray-700">
                      {allTips.map((tip, index) => (
                        <li key={index} className="flex items-start">
                          <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
              </motion.div>
            )}
          </div>

          {/* 右侧：相关功能 */}
          <div className="space-y-6">
            {/* 分类信息 */}
            <Card variant="glass">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">分类信息</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">主要分类</span>
                    <span className="font-medium">{getCategoryChinese(recipe.category)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">难度</span>
                    <span className={`px-2 py-1 rounded text-sm font-medium ${
                      recipe.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                      recipe.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {getDifficultyChinese(recipe.difficulty)}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            {/* 类似菜谱推荐 */}
            <Card variant="glass">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">探索更多</h3>
                <div className="space-y-3">
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => router.push(`/dishes?category=${recipe.category}`)}
                  >
                    <ChefHat className="w-4 h-4 mr-2" />
                    查看更多{getCategoryChinese(recipe.category)}菜谱
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => router.push('/dishes')}
                  >
                    <Bookmark className="w-4 h-4 mr-2" />
                    返回美食大全
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </main>

      <footer className="bg-white/80 backdrop-blur-sm border-t border-gray-200/20 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <ChefHat className="w-5 h-5 text-blue-500" />
              <span className="text-lg font-semibold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600">
                成为生活的嚼嚼者
              </span>
            </div>
            <p className="text-gray-600 text-sm">
              基于图RAG技术的智能烹饪助手 · 让美食更简单
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}