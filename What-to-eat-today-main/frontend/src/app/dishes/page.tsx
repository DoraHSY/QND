'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Search, Filter, Grid, List, ChevronLeft, Clock, Users, ChefHat, Heart} from 'lucide-react'
import { useRouter } from 'next/navigation'

import { RecipeCard } from '@/components/recipe'
import { Button, Input, Card } from '@/components/ui'
import { Recipe, SearchFilters } from '@/types'
import { useAppStore } from '@/store/useAppStore'
import { getAllRecipes, getCachedRecipes } from '@/lib/recipes'
import { useSearchParams } from 'next/navigation'



export default function AllDishesPage() {
  const router = useRouter()
  const { isRecipeFavorited, toggleFavorite } = useAppStore()
  const searchParams = useSearchParams()
  const categoryFromUrl = searchParams.get('category')

  const [allRecipes, setAllRecipes] = useState<Recipe[]>([])
  const [filteredRecipes, setFilteredRecipes] = useState<Recipe[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [filters, setFilters] = useState<SearchFilters>({
      category: categoryFromUrl || undefined
    })
  const [showFilters, setShowFilters] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const recipesPerPage = 12


  const loadAllRecipes = useCallback(async (forceRefresh = false) => {
  setIsLoading(true)
  try {
    const apiRecipes = forceRefresh
      ? await getAllRecipes()
      : await getCachedRecipes()

    // ✅ 只使用真实 API 数据
    setAllRecipes(apiRecipes)
    setFilteredRecipes(apiRecipes)

    console.log('【全部菜肴】加载了', apiRecipes.length, '个菜谱')
  } catch (error) {
    console.error('加载所有菜谱失败：', error)
    // ❌ 不再兜底测试数据
    setAllRecipes([])
    setFilteredRecipes([])
  } finally {
    setIsLoading(false)
  }
}, [])


  // 初始加载
  useEffect(() => {
    loadAllRecipes()
  }, [loadAllRecipes])

  useEffect(() => {
      if (categoryFromUrl) {
        setFilters(prev => ({
          ...prev,
          category: categoryFromUrl
        }))
      }
    }, [categoryFromUrl])


  // 搜索和筛选功能
  useEffect(() => {
    let result = [...allRecipes]

    // 文本搜索
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(recipe =>
        recipe.name.toLowerCase().includes(query) ||
        recipe.description.toLowerCase().includes(query) ||
        recipe.tags.some(tag => tag.toLowerCase().includes(query))
      )
    }

    // 难度筛选
    if (filters.difficulty) {
      result = result.filter(recipe => recipe.difficulty === filters.difficulty)
    }

    // 类别筛选
    if (filters.category) {
      result = result.filter(recipe => recipe.category === filters.category)
    }

    // 最大烹饪时间筛选
    if (filters.maxCookingTime) {
      result = result.filter(recipe =>
        recipe.cookingTime <= filters.maxCookingTime!
      )
    }

    setFilteredRecipes(result)
    setCurrentPage(1) // 重置到第一页
  }, [searchQuery, filters, allRecipes])

  // 获取所有类别
  const categories = Array.from(new Set(allRecipes.map(recipe => recipe.category)))

  // 分页计算
  const totalPages = Math.ceil(filteredRecipes.length / recipesPerPage)
  const startIndex = (currentPage - 1) * recipesPerPage
  const endIndex = startIndex + recipesPerPage
  const currentRecipes = filteredRecipes.slice(startIndex, endIndex)



  const handleRecipeClick = (recipe: Recipe) => {
  router.push(`/dishes/${encodeURIComponent(recipe.id)}`)
}



  const handleResetFilters = () => {
    setSearchQuery('')
    setFilters({})
  }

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
              <p className="text-gray-600">正在加载美食库...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* 头部 */}
      <nav className="bg-white/80 backdrop-blur-sm border-b border-gray-200/20 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/')}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                返回首页
              </Button>
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <ChefHat className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600">
                美食大全
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                共 {allRecipes.length} 道菜肴
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* 主内容 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 搜索和筛选区域 */}
        <Card variant="glass" className="mb-8 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  placeholder="搜索菜肴名称、描述或标签..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-full"
                />
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="w-4 h-4 mr-2" />
                筛选
              </Button>

              <div className="flex space-x-2">
                <Button
                  variant={viewMode === 'grid' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                >
                  <Grid className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* 筛选面板 */}
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-6 pt-6 border-t border-gray-200/20"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    难度
                  </label>
                  <div className="flex space-x-2">
                    {(['easy', 'medium', 'hard'] as const).map((difficulty) => (
                      <Button
                        key={difficulty}
                        variant={filters.difficulty === difficulty ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => setFilters(prev => ({
                          ...prev,
                          difficulty: prev.difficulty === difficulty ? undefined : difficulty
                        }))}
                      >
                        {difficulty === 'easy' ? '简单' : difficulty === 'medium' ? '中等' : '困难'}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    类别
                  </label>
                  <select
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={filters.category || ''}
                    onChange={(e) => setFilters(prev => ({
                      ...prev,
                      category: e.target.value || undefined
                    }))}
                  >
                    <option value="">所有类别</option>
                    {categories.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    最大烹饪时间
                  </label>
                  <div className="flex items-center space-x-4">
                    <Input
                      type="number"
                      placeholder="分钟"
                      value={filters.maxCookingTime || ''}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        maxCookingTime: e.target.value ? parseInt(e.target.value) : undefined
                      }))}
                      className="w-32"
                    />
                    <Clock className="w-4 h-4 text-gray-400" />
                  </div>
                </div>
              </div>

              {(searchQuery || Object.keys(filters).length > 0) && (
                <div className="mt-6 flex justify-end">
                  <Button
                    variant="ghost"
                    onClick={handleResetFilters}
                  >
                    重置筛选
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </Card>

        {/* 结果统计 */}
        <div className="mb-6 flex items-center justify-between">
          <div className="text-gray-600">
            找到 {filteredRecipes.length} 道菜肴
            {searchQuery && <span>，搜索关键词："{searchQuery}"</span>}
          </div>
          {filteredRecipes.length > 0 && (
            <div className="text-sm text-gray-500">
              第 {currentPage} 页，共 {totalPages} 页
            </div>
          )}
        </div>

        {/* 菜肴展示区域 */}
        {filteredRecipes.length > 0 ? (
          <>
            {viewMode === 'grid' ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
              >
                {currentRecipes.map((recipe, index) => (
                  <motion.div
                    key={recipe.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <RecipeCard
                      recipe={recipe}
                      onSelect={handleRecipeClick}
                      className="h-full"
                    />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                {currentRecipes.map((recipe, index) => (
                  <motion.div
                    key={recipe.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card
                      hover
                      onClick={() => handleRecipeClick(recipe)}
                      className="hover:shadow-lg"
                    >
                      <div className="p-4 flex items-center">
                        <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex-shrink-0 mr-4 flex items-center justify-center">
                          {recipe.imageUrl ? (
                            <img
                              src={recipe.imageUrl}
                              alt={recipe.name}
                              className="w-full h-full object-cover rounded-lg"
                            />
                          ) : (
                            <ChefHat className="w-8 h-8 text-gray-400" />
                          )}
                        </div>

                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900">
                                {recipe.name}
                              </h3>
                              <p className="text-gray-600 text-sm mt-1 line-clamp-2">
                                {recipe.description}
                              </p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleFavorite(recipe.id)
                              }}
                              className="text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <Heart
                                className={`w-5 h-5 ${isRecipeFavorited(recipe.id) ? 'fill-red-500 text-red-500' : ''}`}
                              />
                            </button>
                          </div>

                          <div className="flex items-center space-x-6 mt-3 text-sm text-gray-500">
                            <div className="flex items-center space-x-1">
                              <Clock className="w-4 h-4" />
                              <span>{recipe.cookingTime}分钟</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Users className="w-4 h-4" />
                              <span>{recipe.servings}人份</span>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              recipe.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                              recipe.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {recipe.difficulty === 'easy' ? '简单' :
                               recipe.difficulty === 'medium' ? '中等' : '困难'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            )}

            {/* 分页 */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center">
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                  >
                    上一页
                  </Button>

                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum
                    if (totalPages <= 5) {
                      pageNum = i + 1
                    } else if (currentPage <= 3) {
                      pageNum = i + 1
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i
                    } else {
                      pageNum = currentPage - 2 + i
                    }

                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? 'primary' : 'ghost'}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    )
                  })}

                  <Button
                    variant="ghost"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                  >
                    下一页
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <Card variant="glass" className="p-12 text-center">
            <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              没有找到匹配的菜肴
            </h3>
            <p className="text-gray-600 mb-6">
              {searchQuery
                ? `没有找到包含"${searchQuery}"的菜肴，请尝试其他关键词。`
                : '当前筛选条件下没有菜肴，请尝试调整筛选条件。'}
            </p>
            <Button
              variant="primary"
              onClick={handleResetFilters}
            >
              重置筛选条件
            </Button>
          </Card>
        )}
      </main>

      {/* 页脚 */}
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
            <p className="text-gray-500 text-xs mt-2">
              美食大全 · 共收录 {allRecipes.length} 道菜肴
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}