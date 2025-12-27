'use client'

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Check, Clock, Thermometer, ChefHat, Play, Pause, RotateCcw } from 'lucide-react'
import { CookingStep, convertRawStepsToCookingSteps } from '@/types'
import { Card, Button } from '@/components/ui'

interface CookingStepsProps {
  // 结构化步骤（原有）
  steps?: CookingStep[]
  // 新增：接收后端返回的纯字符串步骤数组
  rawSteps?: string[]
  currentStep?: number
  onStepComplete?: (stepId: string) => void
  onStepChange?: (stepNumber: number) => void
  className?: string
}

const CookingSteps: React.FC<CookingStepsProps> = ({
  steps: propSteps = [],
  rawSteps = [],
  currentStep = 0,
  onStepComplete,
  onStepChange,
  className = ''
}) => {
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set())
  const [timers, setTimers] = useState<Record<string, { remaining: number; isRunning: boolean }>>({})
  // 处理后的步骤：优先使用rawSteps转换，否则用原有结构化steps
  const [processedSteps, setProcessedSteps] = useState<CookingStep[]>([])

  // 初始化：转换纯字符串步骤为结构化CookingStep + 调试日志
  useEffect(() => {
    // 调试：打印传入的原始数据，确认是否有值
    console.log('传入的rawSteps:', rawSteps)
    console.log('传入的propSteps:', propSteps)

    let finalSteps: CookingStep[] = []
    // 优先使用后端返回的纯字符串步骤（过滤空字符串）
    const validRawSteps = rawSteps.filter(step => step && step.trim().length > 0)
    if (validRawSteps.length > 0) {
      finalSteps = convertRawStepsToCookingSteps(validRawSteps)
    } else {
      // 否则使用原有结构化步骤（过滤空的description）
      finalSteps = propSteps.filter(step => step.description && step.description.trim().length > 0)
    }

    // 调试：打印处理后的步骤
    console.log('处理后的steps:', finalSteps)
    setProcessedSteps(finalSteps)
  }, [propSteps, rawSteps])

  const handleStepComplete = (step: CookingStep) => {
    const newCompleted = new Set(completedSteps)

    if (newCompleted.has(step.id)) {
      newCompleted.delete(step.id)
    } else {
      newCompleted.add(step.id)
    }

    setCompletedSteps(newCompleted)
    onStepComplete?.(step.id)

    // 修复：自动下一步逻辑（原逻辑条件写反，且判断步骤数是否超出）
    if (newCompleted.has(step.id) && step.stepNumber < processedSteps.length) {
      onStepChange?.(step.stepNumber)
    }
  }

  const startTimer = (stepId: string, duration: number) => {
    // 先重置定时器状态
    setTimers(prev => ({
      ...prev,
      [stepId]: { remaining: duration * 60, isRunning: true }
    }))

    // 开启定时器，添加清理逻辑防止内存泄漏
    const interval = setInterval(() => {
      setTimers(prev => {
        const timer = prev[stepId]
        // 定时器停止条件：无定时器、未运行、剩余时间为0
        if (!timer || !timer.isRunning || timer.remaining <= 0) {
          clearInterval(interval)
          return prev
        }

        return {
          ...prev,
          [stepId]: { ...timer, remaining: timer.remaining - 1 }
        }
      })
    }, 1000)
  }

  const toggleTimer = (stepId: string) => {
    setTimers(prev => ({
      ...prev,
      [stepId]: {
        ...prev[stepId],
        isRunning: !prev[stepId]?.isRunning
      }
    }))
  }

  const resetTimer = (stepId: string, duration: number) => {
    setTimers(prev => ({
      ...prev,
      [stepId]: { remaining: duration * 60, isRunning: false }
    }))
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-gray-900 flex items-center">
          <ChefHat className="w-5 h-5 mr-2" />
          烹饪步骤
        </h3>

        <div className="text-sm text-gray-600">
          {completedSteps.size} / {processedSteps.length} 已完成
        </div>
      </div>

      {/* 空数据兜底：无步骤时显示提示 */}
      {processedSteps.length === 0 ? (
        <Card variant="glass" className="p-8 text-center">
          <p className="text-gray-500">暂无烹饪步骤信息</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {processedSteps.map((step, index) => {
            const isCompleted = completedSteps.has(step.id)
            const isCurrent = currentStep === step.stepNumber - 1
            const timer = timers[step.id]

            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                // 优化：添加宽度限制，防止内容溢出
                className="w-full"
              >
                <Card
                  variant="glass"
                  className={`cooking-step ${
                    isCurrent ? 'active' : isCompleted ? 'completed' : ''
                  } cursor-pointer`}
                  onClick={() => onStepChange?.(step.stepNumber - 1)}
                  // 优化：移除可能的样式限制，确保内容展示
                  style={{ width: '100%', boxSizing: 'border-box' }}
                >
                  <div className="p-6">
                    <div className="flex items-start space-x-4">
                      {/* 步骤编号/完成状态 */}
                      <div className="flex-shrink-0">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={(e) => {
                            e.stopPropagation() // 阻止冒泡到卡片的点击事件
                            handleStepComplete(step)
                          }}
                          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
                            isCompleted
                              ? 'bg-green-500 text-white'
                              : isCurrent
                              ? 'bg-blue-500 text-white'
                              : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="w-5 h-5" />
                          ) : (
                            <span className="font-medium">{step.stepNumber}</span>
                          )}
                        </motion.button>
                      </div>

                      {/* 步骤内容：优化布局，确保描述显示 */}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-lg font-medium text-gray-900 mb-2">
                          {step.title || `步骤${step.stepNumber}`}
                        </h4>

                        {/* 优化：如果description为空，显示兜底提示 */}
                        <p className="text-gray-700 mb-4 leading-relaxed text-base">
                          {step.description && step.description.trim().length > 0
                            ? step.description
                            : '该步骤暂无具体操作说明'}
                        </p>

                        {/* 步骤信息：如果没有数据，不显示该区域 */}
                        {(step.duration || step.temperature) && (
                          <div className="flex items-center space-x-4 mb-4 text-sm text-gray-600">
                            {step.duration && (
                              <div className="flex items-center space-x-1">
                                <Clock className="w-4 h-4" />
                                <span>{step.duration}分钟</span>
                              </div>
                            )}

                            {step.temperature && (
                              <div className="flex items-center space-x-1">
                                <Thermometer className="w-4 h-4" />
                                <span>{step.temperature}°C</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* 计时器：只有有duration时才显示 */}
                        {step.duration && (
                          <div className="mb-4">
                            <div className="flex items-center space-x-3">
                              {timer ? (
                                <>
                                  <div className="timer-display text-lg font-mono">
                                    {formatTime(timer.remaining)}
                                  </div>

                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      toggleTimer(step.id)
                                    }}
                                  >
                                    {timer.isRunning ? (
                                      <Pause className="w-4 h-4" />
                                    ) : (
                                      <Play className="w-4 h-4" />
                                    )}
                                  </Button>

                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      resetTimer(step.id, step.duration!)
                                    }}
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  variant="glass"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    startTimer(step.id, step.duration!)
                                  }}
                                >
                                  <Clock className="w-4 h-4 mr-2" />
                                  开始计时
                                </Button>
                              )}
                            </div>
                          </div>
                        )}

                        {/* 小贴士：只有有数据时才显示 */}
                        {step.tips && step.tips.length > 0 && (
                          <div className="bg-blue-50/50 rounded-lg p-3">
                            <h5 className="text-sm font-medium text-blue-900 mb-2">💡 小贴士</h5>
                            <ul className="space-y-1">
                              {step.tips.map((tip, tipIndex) => (
                                <li key={tipIndex} className="text-sm text-blue-800">
                                  • {tip}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* 步骤图片：只有有数据时才显示，优化大小防止溢出 */}
                      {step.imageUrl && (
                        <div className="flex-shrink-0 w-24 h-24 hidden sm:block">
                          <img
                            src={step.imageUrl}
                            alt={step.title || `步骤${step.stepNumber}`}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* 进度条：仅当有步骤时显示 */}
      {processedSteps.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">烹饪进度</span>
            <span className="text-sm text-gray-600">
              {Math.round((completedSteps.size / processedSteps.length) * 100)}%
            </span>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-2">
            <motion.div
              className="bg-green-500 h-2 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${(completedSteps.size / processedSteps.length) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default CookingSteps