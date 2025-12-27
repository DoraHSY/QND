'use client'

import React from 'react'
import { motion } from 'framer-motion'

// 定义 Card 组件的属性接口
interface CardProps {
  children: React.ReactNode
  className?: string
  variant?: 'default' | 'glass' | 'elevated'
  hover?: boolean
  onClick?: () => void
}

const Card: React.FC<CardProps> = ({
  children,
  className = '',
  variant = 'default',
  hover = false,
  onClick
}) => {
  // 基础样式类，所有变体共享
  const baseClasses = 'rounded-2xl transition-all duration-300'

  // 变体样式：将 glass 替换为 Tailwind 原生玻璃态样式，不再依赖自定义 glass 类
  const variantClasses = {
    default: 'bg-white shadow-md border border-gray-200',
    glass: 'bg-white/80 backdrop-blur-md border border-gray-200/50', // 原生玻璃态样式
    elevated: 'bg-white shadow-xl border border-gray-100'
  }

  // hover 效果样式
  const hoverClasses = hover ? 'hover:shadow-xl hover:-translate-y-1 cursor-pointer' : ''
  // 可点击样式（兼容没有 hover 但有 onClick 的场景）
  const clickableClasses = onClick ? 'cursor-pointer' : ''

  // 合并所有样式类
  const classes = `${baseClasses} ${variantClasses[variant]} ${hoverClasses} ${clickableClasses} ${className}`

  // 卡片核心内容
  const cardContent = (
    <div className={classes} onClick={onClick}>
      {children}
    </div>
  )

  // 有 hover 或 onClick 时，用 motion 实现动画效果
  if (hover || onClick) {
    return (
      <motion.div
        whileHover={{ y: hover ? -4 : 0 }} // hover 时轻微上移
        whileTap={{ scale: onClick ? 0.98 : 1 }} // 点击时轻微缩放
      >
        {cardContent}
      </motion.div>
    )
  }

  // 无动画时直接返回卡片内容
  return cardContent
}

// 新增命名导出：兼容 RecipeCard.tsx 中的命名导入（核心修复点）
export { Card }
// 保留默认导出：兼容其他可能的导入方式
export default Card

// Card 头部组件
export const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => (
  <div className={`p-6 pb-4 ${className}`}>
    {children}
  </div>
)

// Card 内容组件
export const CardContent: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => (
  <div className={`p-6 pt-0 ${className}`}>
    {children}
  </div>
)

// Card 底部组件
export const CardFooter: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => (
  <div className={`p-6 pt-4 ${className}`}>
    {children}
  </div>
)