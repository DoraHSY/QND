// 基础类型定义
export interface Recipe {
  id: string | number // 🌟 修改：支持string/number类型，匹配store的处理逻辑
  name: string
  description: string
  category: string
  difficulty: 'easy' | 'medium' | 'hard'
  cookingTime: number // 分钟
  prepTime: number // 分钟
  servings: number
  ingredients: Ingredient[]
  // 新增：兼容后端返回的纯字符串食材数组（可选）
  rawIngredients?: string[]
  steps: CookingStep[]
  // 新增：兼容后端返回的纯字符串步骤数组（可选）
  rawSteps?: string[]
  tags: string[]
  nutrition?: NutritionInfo
  rating?: number
  imageUrl?: string
  tips?: string[]
  createdAt: string | Date // 🌟 修改：支持string/Date类型，方便处理日期
  updatedAt: string | Date // 🌟 修改：支持string/Date类型，方便处理日期
}

export interface Ingredient {
  id: string
  name: string
  amount: string
  unit: string
  category?: string
  isOptional?: boolean
  alternatives?: string[]
  checked?: boolean // 用于购物清单
}

export interface CookingStep {
  id: string
  stepNumber: number
  title: string
  description: string
  duration?: number // 分钟
  temperature?: number // 摄氏度
  tips?: string[]
  imageUrl?: string
  completed?: boolean
}

export interface NutritionInfo {
  calories: number
  protein: number // 克
  carbs: number // 克
  fat: number // 克
  fiber: number // 克
  sugar: number // 克
  sodium: number // 毫克
}

// 聊天相关类型
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  metadata?: {
    recipes?: Recipe[]
    suggestions?: string[]
    context?: any
  }
}

export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: Date
  updatedAt: Date
}

// 用户偏好类型
export interface UserPreferences {
  dietaryRestrictions: string[] // 饮食限制
  allergies: string[] // 过敏信息
  favoriteCuisines: string[] // 喜欢的菜系
  dislikedIngredients: string[] // 不喜欢的食材
  spiceLevel: 'mild' | 'medium' | 'hot' // 辣度偏好
  cookingSkill: 'beginner' | 'intermediate' | 'advanced' // 烹饪技能
  mealTypes: string[] // 餐饮类型偏好
  budgetRange: 'low' | 'medium' | 'high' // 预算范围
}

// API响应类型
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

export interface StreamResponse {
  chunk: string
  done: boolean
  metadata?: any
}

// 搜索和过滤类型
export interface SearchFilters {
  category?: string
  difficulty?: string
  maxCookingTime?: number
  ingredients?: string[]
  tags?: string[]
  rating?: number
  page?: number
  page_size?: number
}

export interface SearchResult {
  recipes: Recipe[]
  total: number
  page: number
  pageSize: number
}

// 计时器类型
export interface Timer {
  id: string
  name: string
  duration: number // 秒
  remaining: number // 秒
  isRunning: boolean
  isCompleted: boolean
  stepId?: string // 关联的烹饪步骤
}

// 收藏和评分类型
export interface UserRating {
  recipeId: string // 强制字符串，匹配store的处理
  rating: number // 1-5
  review?: string
  createdAt: Date
}

// 🌟 修改：对齐store中的收藏项类型，添加注释说明
export interface UserFavorite {
  recipeId: string // 强制字符串，store中统一处理为字符串
  createdAt: Date
}

// 状态管理类型
export interface AppState {
  // 用户状态
  user: {
    preferences: UserPreferences
    favorites: UserFavorite[] // 匹配store中的favorites结构
    ratings: UserRating[]
  }

  // 聊天状态
  chat: {
    currentSession: ChatSession | null
    sessions: ChatSession[]
    isLoading: boolean
    isStreaming: boolean
  }

  // 菜谱状态
  recipes: {
    currentRecipe: Recipe | null
    searchResults: SearchResult | null // 🌟 注意：page.tsx中是Recipe[] | null，需确认是否匹配
    recentRecipes: Recipe[]
    isLoading: boolean
  }

  // 烹饪状态
  cooking: {
    activeRecipe: Recipe | null
    currentStep: number
    timers: Timer[]
    completedSteps: string[]
  }

  // UI状态
  ui: {
    theme: 'light' | 'dark'
    sidebarOpen: boolean
    modalOpen: boolean
    toasts: Toast[]
  }
}

export interface Toast {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
  action?: {
    label: string
    onClick: () => void
  }
}

// 组件Props类型
export interface BaseProps {
  className?: string
  children?: React.ReactNode
}

// 路由类型
export type PageParams = {
  [key: string]: string | string[] | undefined
}

export type SearchParams = {
  [key: string]: string | string[] | undefined
}

// ========== 新增：通用工具函数（处理日期和ID） ==========
/**
 * 安全地转换为日期对象
 * @param dateValue 日期字符串/Date对象
 * @returns 有效的Date对象
 */
export const safeParseDate = (dateValue: string | Date | undefined): Date => {
  if (!dateValue) return new Date()
  if (dateValue instanceof Date) return dateValue
  try {
    const date = new Date(dateValue)
    return isNaN(date.getTime()) ? new Date() : date
  } catch {
    return new Date()
  }
}

/**
 * 安全地转换为字符串ID
 * @param id ID值（string/number/undefined）
 * @returns 非空的字符串ID
 */
export const safeParseId = (id: string | number | undefined): string => {
  if (!id) return ''
  return String(id).trim()
}

// ========== 新增：数据转换工具函数（增强版，解决空数据和拆分问题） ==========
/**
 * 将纯字符串步骤数组转换为结构化的CookingStep数组
 * 增强：过滤空字符串、支持自定义标题、处理空白字符
 * @param rawSteps 后端返回的纯字符串步骤数组
 * @param titlePrefix 步骤标题前缀，默认是“步骤”
 * @returns 结构化的CookingStep数组
 */
export const convertRawStepsToCookingSteps = (
  rawSteps: string[],
  titlePrefix: string = '步骤'
): CookingStep[] => {
  // 过滤空字符串和仅含空白字符的元素
  const validSteps = rawSteps.filter(step => step && step.trim().length > 0)

  return validSteps.map((stepText, index) => {
    // 去除首尾空白字符，确保描述内容干净
    const cleanStepText = stepText.trim()
    return {
      id: `step-${index + 1}`, // 🌟 可选：使用更唯一的ID，比如结合recipeId
      stepNumber: index + 1,
      title: `${titlePrefix}${index + 1}`,
      description: cleanStepText || '该步骤暂无具体操作说明', // 兜底描述
      duration: undefined,
      temperature: undefined,
      tips: [],
      imageUrl: undefined,
      completed: false
    }
  })
}

/**
 * 将纯字符串食材数组转换为结构化的Ingredient数组
 * 增强：更智能的拆分规则、处理复杂食材名称、完善空值兜底
 * @param rawIngredients 后端返回的纯字符串食材数组
 * @returns 结构化的Ingredient数组
 */
export const convertRawIngredientsToIngredients = (rawIngredients: string[]): Ingredient[] => {
  // 过滤空字符串和仅含空白字符的元素
  const validIngredients = rawIngredients.filter(ing => ing && ing.trim().length > 0)

  return validIngredients.map((ingredientText, index) => {
    // 去除首尾空白字符
    const cleanText = ingredientText.trim()
    // 定义常见的食材单位，用于更智能的拆分
    const commonUnits = ['g', '克', 'kg', '千克', 'ml', '毫升', 'l', '升', '勺', '杯', '碗', '根', '个', '片', '瓣', '粒', '把', '份']
    let name = cleanText
    let amount = '适量'
    let unit = ''

    // 智能拆分逻辑：从后往前查找数字和单位
    // 匹配数字（支持小数，如1.5、0.5）和单位的正则（增强版：支持多字符单位）
    const regex = /(\d+(\.\d+)?)+\s*([a-zA-Z\u4e00-\u9fa5]{1,2})$/
    const match = cleanText.match(regex)

    if (match) {
      const num = match[1]
      const unitMatch = match[3]
      // 检查是否是常见单位
      if (commonUnits.includes(unitMatch)) {
        amount = num
        unit = unitMatch
        // 截取食材名称（去掉数字和单位部分）
        name = cleanText.replace(regex, '').trim() || cleanText
      }
    }

    // 兜底：如果名称为空，使用原始文本
    if (!name || name.trim().length === 0) {
      name = cleanText
    }

    return {
      id: `ingredient-${index + 1}`, // 🌟 可选：使用更唯一的ID，比如结合recipeId
      name,
      amount,
      unit: unit || '份',
      category: undefined,
      isOptional: false,
      alternatives: [],
      checked: false
    }
  })
}

/**
 * 兼容处理Recipe的步骤数据：支持后端返回rawSteps（纯字符串）或steps（纯字符串/结构化）
 * 解决：后端直接返回steps为纯字符串数组的情况
 * @param recipe 原始菜谱数据
 * @returns 处理后的步骤数组（结构化CookingStep）
 */
export const processRecipeSteps = (recipe: Partial<Recipe>): CookingStep[] => {
  // 优先级：rawSteps（纯字符串）> steps（纯字符串）> steps（结构化）
  if (recipe.rawSteps && Array.isArray(recipe.rawSteps)) {
    return convertRawStepsToCookingSteps(recipe.rawSteps)
  } else if (recipe.steps && Array.isArray(recipe.steps)) {
    // 判断steps是否为纯字符串数组
    const isStringSteps = recipe.steps.every(item => typeof item === 'string')
    if (isStringSteps) {
      return convertRawStepsToCookingSteps(recipe.steps as string[])
    } else {
      // 过滤空描述的结构化步骤，并补全默认值
      return (recipe.steps as CookingStep[]).map(step => ({
        completed: false,
        tips: [],
        ...step,
        description: step.description?.trim() || '该步骤暂无具体操作说明'
      })).filter(step => step.description.trim().length > 0)
    }
  }
  return []
}

/**
 * 兼容处理Recipe的食材数据：支持后端返回rawIngredients（纯字符串）或ingredients（纯字符串/结构化）
 * 解决：后端直接返回ingredients为纯字符串数组的情况
 * @param recipe 原始菜谱数据
 * @returns 处理后的食材数组（结构化Ingredient）
 */
export const processRecipeIngredients = (recipe: Partial<Recipe>): Ingredient[] => {
  // 优先级：rawIngredients（纯字符串）> ingredients（纯字符串）> ingredients（结构化）
  if (recipe.rawIngredients && Array.isArray(recipe.rawIngredients)) {
    return convertRawIngredientsToIngredients(recipe.rawIngredients)
  } else if (recipe.ingredients && Array.isArray(recipe.ingredients)) {
    // 判断ingredients是否为纯字符串数组
    const isStringIngredients = recipe.ingredients.every(item => typeof item === 'string')
    if (isStringIngredients) {
      return convertRawIngredientsToIngredients(recipe.ingredients as string[])
    } else {
      // 补全食材的默认值
      return (recipe.ingredients as Ingredient[]).map(ing => ({
        isOptional: false,
        alternatives: [],
        checked: false,
        unit: ing.unit || '份',
        amount: ing.amount || '适量',
        ...ing
      }))
    }
  }
  return []
}

/**
 * 标准化Recipe数据：处理ID、日期、空值等问题，确保和store/页面逻辑匹配
 * @param recipe 原始菜谱数据
 * @returns 标准化后的Recipe对象
 */
export const normalizeRecipe = (recipe: Partial<Recipe>): Recipe => {
  // 处理ID：确保为string/number，兜底为唯一字符串
  const recipeId = recipe.id ?? `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  // 处理日期：转换为有效的Date对象，再转为字符串（可选，根据需求调整）
  const createdAt = safeParseDate(recipe.createdAt)
  const updatedAt = safeParseDate(recipe.updatedAt)

  return {
    id: recipeId,
    name: recipe.name || '未命名菜谱',
    description: recipe.description || '暂无描述',
    category: recipe.category || '未分类',
    difficulty: recipe.difficulty || 'medium',
    cookingTime: recipe.cookingTime || 0,
    prepTime: recipe.prepTime || 0,
    servings: recipe.servings || 1,
    ingredients:
  Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0
    ? recipe.ingredients
    : processRecipeIngredients(recipe),

steps:
  Array.isArray(recipe.steps) && recipe.steps.length > 0
    ? recipe.steps
    : processRecipeSteps(recipe),

    tips: Array.isArray(recipe.tips) ? recipe.tips : [],
    rawIngredients: recipe.rawIngredients,
    rawSteps: recipe.rawSteps,
    tags: recipe.tags || [],
    nutrition: recipe.nutrition,
    rating: recipe.rating,
    imageUrl: recipe.imageUrl,
    createdAt: createdAt, // 可根据需求改为：createdAt.toISOString()
    updatedAt: updatedAt, // 可根据需求改为：updatedAt.toISOString()
  } as Recipe

  console.log('🧪 normalizeRecipe ingredients:', recipe.ingredients)
  console.log('🧪 normalizeRecipe steps:', recipe.steps)

}