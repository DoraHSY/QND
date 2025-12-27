'use client'

import React, { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  ChefHat, Clock, Users, Heart, Share2,
  ArrowLeft, Play, BookOpen, Timer, Thermometer,
  Pause, RotateCcw, Check, ChevronLeft, ChevronRight, X
} from 'lucide-react'
import { Button, Card, CardContent, LoadingSpinner } from '@/components/ui'
import { IngredientList, CookingSteps } from '@/components/recipe'
import { useAppStore } from '@/store'
import { useRecipes } from '@/hooks'
// 关键：导入新增的兼容处理函数，替换原有单个转换函数
import { Recipe, processRecipeSteps, processRecipeIngredients } from '@/types'

const RecipeDetailPage: React.FC = () => {
  const params = useParams()
  const router = useRouter()
  const recipeId = params.id as string

  const {
    cooking,
    startCooking,
    stopCooking,
    setCurrentStep,
    completeStep,
    timers,
    startTimer,
    toggleTimer,
    resetTimer,
    addToast
  } = useAppStore()

  const {
    currentRecipe,
    isLoading,
    getRecipeDetails,
    toggleFavorite,
    isFavorited
  } = useRecipes()

  const [servings, setServings] = useState(1)
  const [activeTab, setActiveTab] = useState<'ingredients' | 'steps' | 'nutrition'>('ingredients')
  const [isCookingMode, setIsCookingMode] = useState(false)
  const handleStartCooking = () => { ... }
  const handleStopCooking = () => { ... }
  // 新增：处理后的步骤和食材（指定类型，提升类型安全）
  const [processedSteps, setProcessedSteps] = useState<Recipe['steps']>([])
  const [processedIngredients, setProcessedIngredients] = useState<Recipe['ingredients']>([])
  // 核心新增：烹饪模式开关，控制是否显示沉浸式烹饪界面



  useEffect(() => {
    if (recipeId) {
      getRecipeDetails(recipeId)
    }
  }, [recipeId])

  // 第一个：处理菜谱数据
  useEffect(() => {
  if (currentRecipe) {
    setServings(currentRecipe.servings || 2)

    const steps = processRecipeSteps(currentRecipe)
    setProcessedSteps(steps)

    const ingredients = processRecipeIngredients(currentRecipe)
    setProcessedIngredients(ingredients)

    console.log('处理后的步骤:', steps)
    console.log('处理后的食材:', ingredients)
   }
  }, [currentRecipe])  // 只依赖 currentRecipe

    // 第二个：处理烹饪模式
    useEffect(() => {
     if (currentRecipe && isCookingMode) {
      startCooking(currentRecipe)
      setCurrentStep(0)
     }
    }, [currentRecipe, isCookingMode])  // 不依赖函数


    const handleStartCooking = () => {
      // 1️⃣ 切换到「步骤」
      setActiveTab('steps')

      // 2️⃣ 稍微等 DOM 更新后滚动（可选）
      setTimeout(() => {
        const el = document.getElementById('cooking-steps')
        el?.scrollIntoView({ behavior: 'smooth' })
      }, 0)
    }


    const handleStopCooking = () => {
      setIsCookingMode(false)
    }


  // 重构：处理开始/结束烹饪模式的逻辑（替代原有跳转）
  const handleToggleCookingMode = () => {
    if (!currentRecipe) return

    if (!isCookingMode) {
      // 进入烹饪模式
      setIsCookingMode(true)
      setActiveTab('steps') // 强制切换到步骤标签
      addToast({
        type: 'success',
        title: '进入烹饪模式',
        message: `开始制作「${currentRecipe.name}」`,
        duration: 2000
      })
    } else {
      // 退出烹饪模式
      setIsCookingMode(false)
      stopCooking()
      addToast({
        type: 'info',
        title: '退出烹饪模式',
        message: '可以继续浏览菜谱',
        duration: 2000
      })
    }
  }

  // 新增：处理步骤完成的逻辑（核心修改：添加退出烹饪模式并切换到步骤标签）
  const handleStepComplete = () => {
    if (!currentRecipe || processedSteps.length === 0) return

    const currentStepData = processedSteps[cooking.currentStep]
    // 标记当前步骤为完成
    completeStep(currentStepData.id)

    // 判断是否是最后一步
    if (cooking.currentStep === processedSteps.length - 1) {
      addToast({
        type: 'success',
        title: '烹饪完成！',
        message: `「${currentRecipe.name}」已做好，快去享用吧~`,
        duration: 3000
      })
      // 核心修改：延迟退出烹饪模式并切换到步骤标签，让用户看到提示后再切换
      setTimeout(() => {
        setIsCookingMode(false)
        setActiveTab('steps') // 强制切换到烹饪步骤标签页
      }, 1000)
    } else {
      // 切换到下一步
      setCurrentStep(cooking.currentStep + 1)
    }
  }

  const handleShare = async () => {
    if (currentRecipe) {
      try {
        await navigator.share({
          title: currentRecipe.name,
          text: currentRecipe.description,
          url: window.location.href
        })
      } catch (error) {
        // 如果不支持原生分享，复制链接
        await navigator.clipboard.writeText(window.location.href)
        addToast({
          type: 'success',
          title: '链接已复制',
          message: '可以分享给朋友了！',
          duration: 3000
        })
      }
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" className="mb-4" />
          <p className="text-gray-600">正在加载菜谱详情...</p>
        </div>
      </div>
    )
  }

  if (!currentRecipe) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <ChefHat className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">菜谱不存在</h2>
          <p className="text-gray-600 mb-6">抱歉，找不到您要查看的菜谱</p>
          <Button onClick={() => router.push('/')}>
            返回首页
          </Button>
        </div>
      </div>
    )
  }

  const difficultyColors = {
    easy: 'text-green-600 bg-green-100',
    medium: 'text-yellow-600 bg-yellow-100',
    hard: 'text-red-600 bg-red-100'
  }

  const difficultyLabels = {
    easy: '简单',
    medium: '中等',
    hard: '困难'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* 顶部导航：烹饪模式下调整样式，新增结束烹饪按钮 */}
      <nav className={`glass border-b border-white/20 sticky top-0 z-40 ${isCookingMode ? 'bg-white/90 backdrop-blur-md' : ''}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Button
              variant="ghost"
              onClick={() => router.back()}
              className="flex items-center"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回
            </Button>

            {/* 烹饪模式下：只显示结束烹饪按钮；非烹饪模式：显示收藏、分享、开始烹饪 */}
            {isCookingMode ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleToggleCookingMode}
                className="flex items-center"
              >
                <X className="w-4 h-4 mr-2" />
                结束烹饪
              </Button>
            ) : (
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleFavorite(currentRecipe.id)}
                >
                  <Heart
                    className={`w-4 h-4 mr-2 ${
                      isFavorited(currentRecipe.id) ? 'text-red-500 fill-current' : ''
                    }`}
                  />
                  {isFavorited(currentRecipe.id) ? '已收藏' : '收藏'}
                </Button>

                <Button variant="ghost" size="sm" onClick={handleShare}>
                  <Share2 className="w-4 h-4 mr-2" />
                  分享
                </Button>

                <Button
                  variant="primary"
                  onClick={handleToggleCookingMode}
                >
                  <Play className="w-4 h-4 mr-2" />
                  开始烹饪
                </Button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 菜谱头部信息：烹饪模式下隐藏 */}
        {!isCookingMode && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* 图片区域 */}
              <div className="relative">
                <Card variant="glass" className="overflow-hidden">
                  <div className="aspect-video bg-gradient-to-br from-blue-100 to-purple-100">
                    {currentRecipe.imageUrl ? (
                      <img
                        src={currentRecipe.imageUrl}
                        alt={currentRecipe.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ChefHat className="w-24 h-24 text-gray-400" />
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              {/* 基本信息 */}
              <div>
                <div className="flex items-center space-x-3 mb-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${difficultyColors[currentRecipe.difficulty]}`}>
                    {difficultyLabels[currentRecipe.difficulty]}
                  </span>
                  <span className="text-sm text-gray-500">{currentRecipe.category || '家常菜'}</span> {/* 兜底 */}
                </div>

                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                  {currentRecipe.name || '未知菜谱'} {/* 兜底 */}
                </h1>

                <p className="text-gray-600 text-lg mb-6 leading-relaxed">
                  {currentRecipe.description || '这是一道美味的菜肴'} {/* 兜底 */}
                </p>

                {/* 统计信息 */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <Card variant="glass">
                    <CardContent className="p-4 text-center">
                      <Clock className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">总用时</p>
                      <p className="text-lg font-semibold">
                        { (currentRecipe.cookingTime || 30) + (currentRecipe.prepTime || 15) } 分钟 {/* 兜底 */}
                      </p>
                    </CardContent>
                  </Card>

                  <Card variant="glass">
                    <CardContent className="p-4 text-center">
                      <Users className="w-6 h-6 text-green-500 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">份数</p>
                      <p className="text-lg font-semibold">{currentRecipe.servings || 2} 人份</p> {/* 兜底 */}
                    </CardContent>
                  </Card>
                </div>
                {/* 标签 */}
                <div className="flex flex-wrap gap-2">
                  {currentRecipe.tags && currentRecipe.tags.length > 0 ? (
                    currentRecipe.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full"
                      >
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">
                      暂无标签
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.section>
        )}

        {/* 标签页导航：烹饪模式下隐藏 */}
        {!isCookingMode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-8"
          >
            <div className="flex space-x-1 glass rounded-xl p-1">
              {[
                { id: 'ingredients', label: '食材清单', icon: BookOpen },
                { id: 'steps', label: '烹饪步骤', icon: Timer },
                { id: 'nutrition', label: '营养信息', icon: Thermometer }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 flex items-center justify-center space-x-2 px-4 py-3 rounded-lg transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'bg-white shadow-md text-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  aria-selected={activeTab === tab.id}
                >
                  <tab.icon className="w-4 h-4" />
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* 标签页内容：区分非烹饪模式和烹饪模式 */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {/* 非烹饪模式：显示原有标签页内容，新增烹饪完成提示 */}
          {!isCookingMode && (
            <>
              {activeTab === 'ingredients' && (
                <IngredientList
                  ingredients={processedIngredients} // 传递处理后的食材
                  servings={servings}
                  originalServings={currentRecipe.servings || 2} // 兜底
                  onServingsChange={setServings}
                  showShoppingList
                />
              )}

              {activeTab === 'steps' && (
                <>
                  {/* 新增：烹饪完成后的全局提示标记 */}
                  {cooking.completedSteps.length === processedSteps.length && processedSteps.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-center text-sm font-medium flex items-center justify-center gap-2"
                    >
                      <Check className="w-5 h-5" />
                      恭喜！该菜谱已完成烹饪
                    </motion.div>
                  )}
                  {/* 关键修改：1. 只传递处理后的steps（已包含兜底） 2. 修复回调函数，关联实际业务逻辑 */}
                  <CookingSteps
                    steps={processedSteps} // 处理后的结构化步骤（已过滤空数据，有兜底）
                    currentStep={cooking.currentStep || 0} // 兜底：当前步骤默认0
                    completedSteps={cooking.completedSteps} // 传递已完成的步骤ID，让组件显示完成状态
                    onStepComplete={(stepId) => {
                      console.log('Step completed:', stepId)
                      completeStep(stepId) // 同步标记步骤完成
                    }}
                    onStepChange={setCurrentStep}
                    className="w-full" // 确保宽度正常
                  />
                </>
              )}

              {activeTab === 'nutrition' && currentRecipe.nutrition && (
                <Card variant="glass">
                  <CardContent className="p-6">
                    <h3 className="text-xl font-semibold mb-4">营养信息 (每份)</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-orange-500">
                          {Math.round((currentRecipe.nutrition.calories || 0) * servings / (currentRecipe.servings || 2))}
                        </p>
                        <p className="text-sm text-gray-600">卡路里</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-blue-500">
                          {Math.round((currentRecipe.nutrition.protein || 0) * servings / (currentRecipe.servings || 2))}g
                        </p>
                        <p className="text-sm text-gray-600">蛋白质</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-green-500">
                          {Math.round((currentRecipe.nutrition.carbs || 0) * servings / (currentRecipe.servings || 2))}g
                        </p>
                        <p className="text-sm text-gray-600">碳水化合物</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-purple-500">
                          {Math.round((currentRecipe.nutrition.fat || 0) * servings / (currentRecipe.servings || 2))}g
                        </p>
                        <p className="text-sm text-gray-600">脂肪</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* 营养信息为空时的兜底 */}
              {activeTab === 'nutrition' && !currentRecipe.nutrition && (
                <Card variant="glass">
                  <CardContent className="p-6 text-center">
                    <p className="text-gray-500">暂无营养信息</p>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* 烹饪模式：显示沉浸式步骤引导（替代原有标签页内容） */}
          {isCookingMode && processedSteps.length > 0 && (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* 当前步骤卡片（放大突出） */}
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="p-8 shadow-xl border-amber-200 bg-white">
                  <div className="text-center mb-6">
                    <span className="inline-block px-4 py-1 bg-amber-100 text-amber-800 rounded-full text-sm font-medium">
                      步骤 {cooking.currentStep + 1}/{processedSteps.length}
                    </span>
                  </div>

                  <h2 className="text-2xl font-bold text-gray-900 mb-4 text-center">
                    {processedSteps[cooking.currentStep].title}
                  </h2>

                  <p className="text-lg text-gray-700 mb-8 leading-relaxed">
                    {processedSteps[cooking.currentStep].description}
                  </p>

                  {/* 步骤辅助工具：计时器（如果步骤有时长） */}
                  {processedSteps[cooking.currentStep].duration && (
                    <div className="flex items-center justify-center space-x-4 mb-8">
                      <div className="bg-gray-100 rounded-lg p-4 min-w-[120px] text-center">
                        <Clock className="w-6 h-6 text-amber-600 mx-auto mb-2" />
                        <span className="text-2xl font-mono">
                          {timers[processedSteps[cooking.currentStep].id]
                            ? `${Math.floor(timers[processedSteps[cooking.currentStep].id].remaining / 60)}:${(timers[processedSteps[cooking.currentStep].id].remaining % 60).toString().padStart(2, '0')}`
                            : `${processedSteps[cooking.currentStep].duration}:00`
                          }
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const stepId = processedSteps[cooking.currentStep].id
                          const duration = processedSteps[cooking.currentStep].duration!
                          if (timers[stepId]) {
                            toggleTimer(stepId)
                          } else {
                            startTimer(stepId, duration)
                          }
                        }}
                      >
                        {timers[processedSteps[cooking.currentStep].id]?.isRunning ? (
                          <Pause className="w-5 h-5 mr-2" />
                        ) : (
                          <Play className="w-5 h-5 mr-2" />
                        )}
                        {timers[processedSteps[cooking.currentStep].id] ? '暂停' : '开始计时'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => resetTimer(
                          processedSteps[cooking.currentStep].id,
                          processedSteps[cooking.currentStep].duration!
                        )}
                      >
                        <RotateCcw className="w-5 h-5 mr-2" />
                        重置
                      </Button>
                    </div>
                  )}

                  {/* 步骤导航按钮 */}
                  <div className="flex justify-between items-center">
                    <Button
                      variant="ghost"
                      disabled={cooking.currentStep === 0}
                      onClick={() => setCurrentStep(cooking.currentStep - 1)}
                    >
                      <ChevronLeft className="w-5 h-5 mr-2" />
                      上一步
                    </Button>

                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleStepComplete}
                      className="px-8 py-3"
                    >
                      {cooking.currentStep === processedSteps.length - 1 ? (
                        <>完成烹饪 <Check className="w-5 h-5 ml-2" /></>
                      ) : (
                        <>完成这步 <ChevronRight className="w-5 h-5 ml-2" /></>
                      )}
                    </Button>
                  </div>
                </Card>
              </motion.div>

              {/* 步骤进度条（精简列表） */}
              <Card className="p-4 bg-white/80 backdrop-blur-sm">
                <h3 className="text-sm font-medium text-gray-500 mb-3">步骤进度</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {processedSteps.map((step, idx) => (
                    <div
                      key={step.id}
                      className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                        idx === cooking.currentStep
                          ? 'bg-amber-100 text-amber-800'
                          : cooking.completedSteps.includes(step.id)
                          ? 'bg-green-50 text-green-700 line-through opacity-70'
                          : 'text-gray-600 hover:bg-gray-50'
                      }`}
                      onClick={() => setCurrentStep(idx)}
                    >
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium ${
                        cooking.completedSteps.includes(step.id)
                          ? 'bg-green-500 text-white'
                          : idx === cooking.currentStep
                          ? 'bg-amber-500 text-white'
                          : 'bg-gray-200 text-gray-600'
                      }`}>
                        {cooking.completedSteps.includes(step.id) ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <span className="text-sm truncate">{step.title}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </motion.div>

        {/* 底部操作区：烹饪模式下隐藏 */}
        {!isCookingMode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-8 text-center"
          >
            <Button
              variant="primary"
              size="lg"
              onClick={handleToggleCookingMode}
              className="px-8 py-4 text-lg"
            >
              <Play className="w-5 h-5 mr-2" />
              开始烹饪
            </Button>
          </motion.div>
        )}
      </main>
    </div>
  )
}

export default RecipeDetailPage