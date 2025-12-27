'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, ShoppingCart, Plus, Minus } from 'lucide-react'
import { Card, Button } from '@/components/ui'

// 1. 保留原有Ingredient类型定义（兼容结构化数据）
export interface Ingredient {
  id: string
  name: string
  amount?: string | number
  unit?: string
  category?: string
  alternatives?: string[]
  isOptional?: boolean
}

// 2. 优化：处理后端字符串的工具函数（解析“食材名 数量”格式，从后往前匹配更精准）
const parseIngredientString = (ingredientStr: string, index: number): Ingredient => {
  // 生成唯一id
  const id = `ingredient-${index}`
  // 去除首尾空格
  const cleanStr = ingredientStr.trim()

  // 匹配数量+单位的正则（支持：数字、小数、中文数字 + 常见单位，从字符串末尾匹配）
  // 匹配规则：末尾的“数量+单位”部分（比如“450g”、“2勺”、“适量”、“500克”、“1/2杯”）
  const amountUnitRegex = /\s+([\d\.\/]+|一|二|三|四|五|六|七|八|九|十|适量|少许|若干)+(\s*[克g斤两毫升ml升l勺茶匙汤匙个根片段颗杯份])?$/
  const match = cleanStr.match(amountUnitRegex)

  if (match) {
    // 提取数量+单位部分和食材名称部分
    const amountUnitPart = match[0].trim() // 比如“450g”、“适量”
    const name = cleanStr.slice(0, cleanStr.length - match[0].length).trim() // 食材名

    // 进一步拆分数量和单位（处理“450g”、“适量”、“500克”等情况）
    // 匹配纯数量部分（数字、中文数字、适量/少许等）
    const pureAmountRegex = /^([\d\.\/]+|一|二|三|四|五|六|七|八|九|十|适量|少许|若干)/
    const amountMatch = amountUnitPart.match(pureAmountRegex)
    const amount = amountMatch ? amountMatch[0] : ''
    // 提取单位部分（去掉数量后的剩余部分）
    const unit = amount ? amountUnitPart.slice(amount.length).trim() : ''

    return {
      id,
      name: name || cleanStr, // 兜底：如果拆分后名称为空，用原字符串
      amount: amount || '',
      unit: unit || '',
      category: '其他', // 默认分类
    }
  } else {
    // 没有匹配到数量单位，直接作为名称，数量设为“适量”
    return {
      id,
      name: cleanStr,
      amount: '适量',
      unit: '',
      category: '其他',
    }
  }
}

interface IngredientListProps {
  // 3. 支持两种类型：Ingredient数组 或 字符串数组
  ingredients: Ingredient[] | string[]
  servings?: number
  originalServings?: number
  onServingsChange?: (servings: number) => void
  onIngredientToggle?: (ingredientId: string, checked: boolean) => void
  showShoppingList?: boolean
  className?: string
}

const IngredientList: React.FC<IngredientListProps> = ({
  ingredients: rawIngredients,
  servings = 1,
  originalServings = 1,
  onServingsChange,
  onIngredientToggle,
  showShoppingList = false,
  className = ''
}) => {
  const [checkedIngredients, setCheckedIngredients] = useState<Set<string>>(new Set())

  // 4. 统一处理食材数据：将字符串数组转换为Ingredient对象数组
  const ingredients: Ingredient[] = Array.isArray(rawIngredients)
    ? rawIngredients.map((item, index) => {
        if (typeof item === 'string') {
          // 过滤空字符串
          if (!item.trim()) {
            return {
              id: `ingredient-${index}`,
              name: '未知食材',
              amount: '适量',
              unit: '',
              category: '其他',
            }
          }
          // 字符串类型：解析为Ingredient对象
          return parseIngredientString(item, index)
        } else {
          // 已经是Ingredient对象：补全默认值（防止缺省）
          return {
            id: item.id || `ingredient-${index}`,
            name: item.name || '未知食材',
            amount: item.amount || '适量',
            unit: item.unit || '',
            category: item.category || '其他',
            alternatives: item.alternatives || [],
            isOptional: item.isOptional || false,
          }
        }
      })
    : []

  // 5. 保留原有逻辑：处理食材勾选
  const handleIngredientToggle = (ingredientId: string) => {
    const newChecked = new Set(checkedIngredients)
    const isChecked = !newChecked.has(ingredientId)

    if (isChecked) {
      newChecked.add(ingredientId)
    } else {
      newChecked.delete(ingredientId)
    }

    setCheckedIngredients(newChecked)
    onIngredientToggle?.(ingredientId, isChecked)
  }

  // 6. 优化数量计算：兼容非数字（如“适量”、“少许”）和字符串数字
  const calculateAmount = (ingredient: Ingredient) => {
    // 如果是非数字（适量、少许、中文数字），直接返回
    const amountStr = ingredient.amount?.toString() || ''
    if (!amountStr || isNaN(parseFloat(amountStr)) || amountStr === '适量' || amountStr === '少许' || amountStr === '若干') {
      return amountStr
    }

    // 数字类型：按份数比例计算
    const ratio = servings / originalServings
    const originalAmount = parseFloat(amountStr)
    const newAmount = originalAmount * ratio

    // 格式化数量显示
    if (newAmount < 1) {
      return newAmount.toFixed(2).replace(/\.?0+$/, '') // 保留有效小数
    } else if (newAmount % 1 === 0) {
      return newAmount.toString() // 整数直接显示
    } else {
      return newAmount.toFixed(1) // 保留1位小数
    }
  }

  // 7. 保留原有逻辑：按分类分组
  const groupedIngredients = ingredients.reduce((groups, ingredient) => {
    const category = ingredient.category || '其他'
    if (!groups[category]) {
      groups[category] = []
    }
    groups[category].push(ingredient)
    return groups
  }, {} as Record<string, Ingredient[]>)

  return (
    <Card variant="glass" className={className}>
      <div className="p-6">
        {/* 标题和份数调节 */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-900 flex items-center">
            <ShoppingCart className="w-5 h-5 mr-2" />
            食材清单
          </h3>

          {onServingsChange && (
            <div className="flex items-center space-x-3">
              <span className="text-sm text-gray-600">份数:</span>
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onServingsChange(Math.max(1, servings - 1))}
                  disabled={servings <= 1}
                >
                  <Minus className="w-4 h-4" />
                </Button>

                <span className="w-8 text-center font-medium">{servings}</span>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onServingsChange(servings + 1)}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* 食材列表：优化空数据兜底样式 */}
        <div className="space-y-6">
          {Object.entries(groupedIngredients).length > 0 ? (
            Object.entries(groupedIngredients).map(([category, categoryIngredients]) => (
              <div key={category}>
                <h4 className="text-sm font-medium text-gray-700 mb-3 uppercase tracking-wide">
                  {category}
                </h4>

                <div className="space-y-2">
                  <AnimatePresence>
                    {categoryIngredients.map((ingredient) => {
                      const isChecked = checkedIngredients.has(ingredient.id)

                      return (
                        <motion.div
                          key={ingredient.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="ingredient-item"
                        >
                          <div className="flex items-center flex-1">
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleIngredientToggle(ingredient.id)}
                              className={`relative w-5 h-5 rounded border-2 transition-all duration-200 ${
                                isChecked
                                  ? 'bg-green-500 border-green-500'
                                  : 'border-gray-300 hover:border-green-400'
                              }`}
                              aria-label={isChecked ? '取消勾选' : '勾选食材'}
                            >
                              <AnimatePresence>
                                {isChecked && (
                                  <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    exit={{ scale: 0 }}
                                    className="absolute inset-0 flex items-center justify-center"
                                  >
                                    <Check className="w-3 h-3 text-white" />
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.button>

                            <div className="ml-3 flex-1">
                              <div className="flex items-center justify-between">
                                <span
                                  className={`font-medium transition-all duration-200 ${
                                    isChecked
                                      ? 'text-gray-500 line-through'
                                      : 'text-gray-900'
                                  }`}
                                >
                                  {ingredient.name}
                                </span>

                                {/* 优化：数量或单位有值就显示（包括“适量”） */}
                                {(ingredient.amount || ingredient.unit) && (
                                  <span className="text-sm text-gray-600">
                                    {calculateAmount(ingredient)} {ingredient.unit}
                                  </span>
                                )}
                              </div>

                              {ingredient.alternatives && ingredient.alternatives.length > 0 && (
                                <p className="text-xs text-gray-500 mt-1">
                                  可替代: {ingredient.alternatives.join(', ')}
                                </p>
                              )}
                            </div>

                            {ingredient.isOptional && (
                              <span className="ml-2 px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                                可选
                              </span>
                            )}
                          </div>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </div>
              </div>
            ))
          ) : (
            // 空数据兜底：优化样式，添加图标更友好
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <ShoppingCart className="w-10 h-10 mb-3 opacity-50" />
              <p className="text-lg">暂无食材信息</p>
              <p className="text-sm mt-1">该菜谱的食材清单尚未完善</p>
            </div>
          )}
        </div>

        {/* 统计信息：兼容空数据，避免显示“0/0”的尴尬 */}
        <div className="mt-6 pt-4 border-t border-white/10">
          {ingredients.length > 0 ? (
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>
                已选择 {checkedIngredients.size} / {ingredients.length} 项食材
              </span>

              {showShoppingList && checkedIngredients.size > 0 && (
                <Button variant="ghost" size="sm">
                  添加到购物清单
                </Button>
              )}
            </div>
          ) : (
            <div className="text-sm text-gray-500 text-center">
              暂无食材可选择
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

export default IngredientList