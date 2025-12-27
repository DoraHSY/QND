'use client'

import React, { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Search, Heart, ChefHat, Sparkles, X, Eye } from 'lucide-react'
import { Button, Card, CardContent, Input } from '@/components/ui'
import { RecipeCard } from '@/components/recipe'
import { useAppStore } from '@/store'
import { useRecipes } from '@/hooks'
import { Recipe } from '@/types'
import { useRouter } from 'next/navigation'

// 导入菜谱相关函数（保留，后续可恢复接口使用）
import { getCachedRecipes, getAllRecipes } from '@/lib/recipes'

// ========== 强制测试菜谱数据（核心：确保allRecipes有数据） ==========
const TEST_RECIPES: Recipe[] = [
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
  {
    id: "4",
    name: "冬瓜酿肉",
    description: "荤素搭配，鲜香味美",
    category: "家常菜",
    difficulty: "medium",
    cookingTime: 25,
    prepTime: 10,
    servings: 2,
    ingredients: [],
    steps: [],
    tags: ["家常菜", "荤素搭配"],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const HomePage: React.FC = () => {
  const router = useRouter()
  const {
    createChatSession,
    ui,
    setSidebarOpen,
    user: { favorites = [] },
    isRecipeFavorited,
    toggleFavorite
  } = useAppStore()
  const { getRecommendations } = useRecipes()

  const [recommendations, setRecommendations] = useState<Recipe[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [sidebarType, setSidebarType] = useState<'search' | 'favorites' | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Recipe[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [allRecipes, setAllRecipes] = useState<Recipe[]>([])
  const [favoriteRecipes, setFavoriteRecipes] = useState<Recipe[]>([])

  // 加载推荐菜谱（同时合并测试数据）
  const loadRecommendations = useCallback(async () => {
    setIsLoading(true)
    try {
      // 尝试调用推荐接口，失败则使用测试数据
      let recs = []
      try {
        recs = await getRecommendations()
      } catch (error) {
        console.warn('推荐接口调用失败，使用测试数据：', error)
        recs = TEST_RECIPES.slice(0, 3) // 取前3个测试菜谱作为推荐
      }
      setRecommendations(recs)
      // 合并推荐菜谱到allRecipes（去重）
      setAllRecipes(prev => {
        const newRecipes = recs.filter(rec => !prev.some(r => String(r.id) === String(rec.id)))
        return [...prev, ...newRecipes]
      })
      console.log('【调试】推荐菜谱已合并到allRecipes：', recs)
    } catch (error) {
      console.error('加载推荐菜谱失败：', error)
      setRecommendations(TEST_RECIPES.slice(0, 3)) // 兜底用测试数据
    } finally {
      setIsLoading(false)
    }
  }, [getRecommendations])

  // 加载所有菜谱（API + 测试数据兜底）
  const loadAllRecipes = useCallback(async (forceRefresh = false) => {
    try {
      // 尝试调用API，失败则使用测试数据
      let apiRecipes = []
      try {
        apiRecipes = forceRefresh ? await getAllRecipes() : await getCachedRecipes()
      } catch (error) {
        console.warn('API调用失败，使用测试数据：', error)
        apiRecipes = TEST_RECIPES
      }
      // 合并API菜谱和测试数据（去重）
      const combinedRecipes = [...apiRecipes]
      TEST_RECIPES.forEach(rec => {
        if (!combinedRecipes.some(r => String(r.id) === String(rec.id))) {
          combinedRecipes.push(rec)
        }
      })
      setAllRecipes(combinedRecipes)
      console.log('【调试】合并后的所有菜谱：', combinedRecipes)
    } catch (error) {
      console.error('加载所有菜谱失败：', error)
      setAllRecipes(TEST_RECIPES) // 最终兜底用测试数据
    }
  }, [])

  // 收藏筛选逻辑
  const loadFavoriteRecipes = useCallback(() => {
    console.log('【调试】当前收藏数据favorites：', favorites)
    console.log('【调试】当前所有菜谱allRecipes：', allRecipes)

    // 处理边界情况
    if (allRecipes.length === 0 || favorites.length === 0) {
      setFavoriteRecipes([])
      return
    }

    // 统一处理收藏ID：转字符串，过滤空值
    const favoriteIds = favorites
      .map(item => (item?.recipeId ? String(item.recipeId).trim() : ''))
      .filter(id => id)

    console.log('【调试】处理后的收藏ID列表：', favoriteIds)

    // 筛选菜谱：统一转字符串匹配
    const filteredFavorites = allRecipes.filter(recipe => {
      if (!recipe.id) return false
      const recipeIdStr = String(recipe.id).trim()
      return favoriteIds.includes(recipeIdStr)
    })

    console.log('【调试】筛选后的收藏菜谱：', filteredFavorites)
    setFavoriteRecipes(filteredFavorites)
  }, [favorites, allRecipes])

  // ========== 核心：强制赋值测试数据，确保allRecipes有数据 ==========
  useEffect(() => {
    // 直接给allRecipes赋值测试数据（优先级最高）
    setAllRecipes(TEST_RECIPES)
    // 同时设置推荐菜谱为测试数据的前3个
    setRecommendations(TEST_RECIPES.slice(0, 3))
    setIsLoading(false)
    console.log("【强制测试】allRecipes已赋值测试数据：", TEST_RECIPES)
  }, [])

  // 初始化加载数据（保留，后续可恢复接口使用）
  useEffect(() => {
    Promise.all([loadAllRecipes(), loadRecommendations()])
  }, [loadAllRecipes, loadRecommendations])

  // 监听favorites和allRecipes变化，自动刷新收藏列表
  useEffect(() => {
    loadFavoriteRecipes()
  }, [loadFavoriteRecipes, favorites, allRecipes])

  // 切换到收藏侧边栏时，强制刷新一次数据
  useEffect(() => {
    if (sidebarType === 'favorites') {
      loadFavoriteRecipes()
    }
  }, [sidebarType, loadFavoriteRecipes])

  // 搜索函数
  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim() || !allRecipes.length) {
      setSearchResults([])
      return
    }

    setIsSearching(true)
    try {
      const query = searchQuery.toLowerCase()
      const filtered = allRecipes.filter(recipe => {
        return (
          recipe.name.toLowerCase().includes(query) ||
          (recipe.description && recipe.description.toLowerCase().includes(query)) ||
          (recipe.tags && recipe.tags.some(tag => tag.toLowerCase().includes(query)))
        )
      })
      setSearchResults(filtered)
    } catch (error) {
      setSearchResults([])
      console.error('搜索出错：', error)
    } finally {
      setIsSearching(false)
    }
  }, [searchQuery, allRecipes])

  // 回车键搜索
  const handleKeyPress = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }, [handleSearch])

  const handleRefreshRecommendations = () => {
    loadRecommendations()
  }

  const handleStartChat = () => {
    const sessionId = createChatSession('今天吃什么？')
    router.push(`/chat?session=${sessionId}`)
  }

  // ========== 新增：查看全部菜肴功能 ==========
  const handleViewAllDishes = () => {
    router.push('/dishes')
  }

  const handleOpenSidebar = (type: 'search' | 'favorites') => {
    setSidebarType(type)
    setSidebarOpen(true)
    if (type === 'search') {
      setSearchQuery('')
      setSearchResults([])
    }
  }

  const handleCloseSidebar = () => {
    setSidebarOpen(false)
    setSidebarType(null)
  }

  const handleRecipeClick = (recipeId: string) => {
    router.push(`/dishes/${encodeURIComponent(recipeId)}`)
    handleCloseSidebar()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* 侧边栏 */}
      <AnimatePresence>
        {ui.sidebarOpen && (
          <>
            {/* 移动端遮罩 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={handleCloseSidebar}
            />

            {/* 侧边栏内容 */}
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className="fixed left-0 top-0 h-full w-80 bg-white/90 backdrop-blur-sm border-r border-gray-200/20 z-50 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 侧边栏头部 */}
              <div className="p-4 border-b border-gray-200/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {sidebarType === 'search' ? (
                      <>
                        <Search className="w-6 h-6 text-blue-500" />
                        <h2 className="text-lg font-semibold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600">搜索菜谱</h2>
                      </>
                    ) : (
                      <>
                        <Heart className="w-6 h-6 text-red-500" />
                        <h2 className="text-lg font-semibold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600">我的收藏</h2>
                      </>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCloseSidebar}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* 侧边栏内容 */}
              <div className="flex-1 overflow-y-auto p-4">
                {sidebarType === 'search' ? (
                  <div className="space-y-4">
                    <div className="flex space-x-2">
                      <Input
                        placeholder="搜索菜谱..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={handleKeyPress}
                        disabled={isSearching}
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleSearch}
                        disabled={isSearching || !searchQuery.trim()}
                      >
                        <Search className="w-4 h-4" />
                      </Button>
                    </div>

                    {/* 搜索状态和结果展示 */}
                    {isSearching ? (
                      <div className="text-gray-500 text-center py-4">
                        正在搜索中...
                      </div>
                    ) : searchResults.length > 0 ? (
                      <div className="space-y-3">
                        {searchResults.map((recipe) => (
                          <Card
                            key={recipe.id}
                            className="cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => handleRecipeClick(String(recipe.id))}
                          >
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between">
                                <p className="font-medium">{recipe.name}</p>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    toggleFavorite(recipe.id)
                                  }}
                                  className="text-gray-400 hover:text-red-500 transition-colors"
                                >
                                  <Heart
                                    className={`w-4 h-4 ${isRecipeFavorited(recipe.id) ? 'fill-red-500 text-red-500' : ''}`}
                                  />
                                </button>
                              </div>
                              <p className="text-sm text-gray-500 truncate">{recipe.description || '暂无描述'}</p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : searchQuery.trim() ? (
                      <div className="text-gray-500 text-center py-4">
                        未找到相关菜谱
                      </div>
                    ) : (
                      <div className="text-gray-500 text-center py-4">
                        输入关键词搜索菜谱
                      </div>
                    )}
                  </div>
                ) : (
                  // 收藏列表
                  favoriteRecipes.length > 0 ? (
                    <div className="space-y-3">
                      {favoriteRecipes.map((recipe) => (
                        <Card
                          key={recipe.id}
                          className="cursor-pointer hover:shadow-md transition-shadow"
                          onClick={() => handleRecipeClick(String(recipe.id))}
                        >
                          <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                              <p className="font-medium">{recipe.name}</p>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleFavorite(recipe.id)
                                }}
                                className="text-red-500 hover:text-red-600 transition-colors"
                              >
                                <Heart className="w-4 h-4 fill-red-500" />
                              </button>
                            </div>
                            <p className="text-sm text-gray-500 truncate">{recipe.description || '暂无描述'}</p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-gray-500 text-center py-8">
                      暂无收藏的菜谱
                    </div>
                  )
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* 头部导航 */}
      <nav className="bg-white/80 backdrop-blur-sm border-b border-gray-200/20 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <ChefHat className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600">今天吃什么</h1>
            </div>

            <div className="flex items-center space-x-4">
              {/* ========== 新增：查看全部按钮 ========== */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleViewAllDishes}
              >
                <Eye className="w-4 h-4 mr-2" />
                查看全部
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleOpenSidebar('search')}
              >
                <Search className="w-4 h-4 mr-2" />
                搜索
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleOpenSidebar('favorites')}
              >
                <Heart className="w-4 h-4 mr-2" />
                收藏
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* 主内容区域 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 欢迎区域 */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="max-w-3xl mx-auto">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6"
            >
              <Sparkles className="w-10 h-10 text-white" />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-4xl md:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600 mb-6"
            >
              今天吃什么？
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-xl text-gray-600 mb-8"
            >
              AI美食助手为您推荐个性化菜谱，提供详细烹饪指导
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Button
                variant="primary"
                size="lg"
                onClick={handleStartChat}
                className="text-lg px-8 py-4"
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                开始对话
              </Button>

              {/* ========== 新增：查看全部菜肴按钮 ========== */}
              <Button
                variant="secondary"
                size="lg"
                onClick={handleViewAllDishes}
                className="text-lg px-8 py-4"
              >
                <Eye className="w-5 h-5 mr-2" />
                浏览全部菜肴
              </Button>
            </motion.div>
          </div>
        </motion.section>

        {/* 快速问题 */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mb-16"
        >
          <h2 className="text-2xl font-semibold text-gray-900 mb-6 text-center">
            💡 快速开始
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickQuestions.map((question, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + index * 0.1 }}
              >
                <Card
                  variant="default"
                  className="cursor-pointer h-full flex items-center justify-center hover:shadow-md transition-shadow"
                  onClick={() => {
                    const sessionId = createChatSession(question)
                    router.push(`/chat?session=${sessionId}&q=${encodeURIComponent(question)}`)
                  }}
                >
                  <div className="p-4 w-full text-center">
                    <p className="text-gray-700 leading-relaxed">{question}</p>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* 推荐菜谱 */}
        {recommendations.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mb-16"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-gray-900 flex items-center">
                <Heart className="w-6 h-6 text-red-500 mr-2" />
                为您推荐
              </h2>
              <div className="flex items-center space-x-4">
                <Button
                  variant="ghost"
                  onClick={handleRefreshRecommendations}
                  disabled={isLoading}
                >
                  换一批
                </Button>

                {/* ========== 新增：查看全部链接 ========== */}
                <Button
                  variant="ghost"
                  onClick={handleViewAllDishes}
                  className="text-blue-600 hover:text-blue-700"
                >
                  查看全部 →
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendations.map((recipe, index) => (
                <motion.div
                  key={recipe.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9 + index * 0.1 }}
                >
                  <RecipeCard
                    recipe={recipe}
                    onSelect={(recipe) => {
                      router.push(`/dishes/${encodeURIComponent(String(recipe.id))}`)
                    }}
                  />
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {/* 加载状态 */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="flex justify-center space-x-2 mb-4">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
            <p className="text-gray-600">正在为您准备美食推荐...</p>
          </div>
        )}

        {/* ========== 新增：底部CTA区域 ========== */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
          className="text-center py-16"
        >
          <Card variant="glass" className="p-12">
            <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600 mb-4">
              探索更多美味
            </h2>
            <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
              我们拥有丰富的菜谱库，包含家常菜、地方特色、健康轻食等多种类型，满足您的不同口味需求。
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                variant="primary"
                size="lg"
                onClick={handleViewAllDishes}
                className="text-lg px-8 py-4"
              >
                <Eye className="w-5 h-5 mr-2" />
                浏览全部菜肴
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={handleStartChat}
                className="text-lg px-8 py-4"
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                咨询AI助手
              </Button>
            </div>
          </Card>
        </motion.section>
      </main>

      {/* 页脚 */}
      <footer className="bg-white/80 backdrop-blur-sm border-t border-gray-200/20 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <ChefHat className="w-5 h-5 text-blue-500" />
              <span className="text-lg font-semibold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600">今天吃什么</span>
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

// 定义quickQuestions数组
const quickQuestions = [
  '今天晚餐吃什么好？',
  '有什么简单易做的家常菜？',
  '适合减肥的低卡菜谱',
  '30分钟内能做完的菜',
  '适合新手的烘焙食谱',
  '下饭的家常菜推荐'
]

export default HomePage