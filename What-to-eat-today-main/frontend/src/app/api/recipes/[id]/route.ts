// /app/api/recipes/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs-extra'
import path from 'path'
import matter from 'gray-matter'


// 真实菜谱数据路径
const REAL_DISHES_PATH = path.join(process.cwd(), '..', 'data', 'dishes')

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params
    const id = decodeURIComponent(rawId)

    console.log('=================== 菜谱详情API ===================')
    console.log('🔍 rawId:', rawId)
    console.log('🔍 decoded id:', id)


    // 1. 解析ID格式：aquatic-咖喱炒蟹
    const parts = id.split('-')
    if (parts.length < 2) {
      console.log('❌ 无效的ID格式')
      return NextResponse.json({
        success: false,
        error: '无效的菜谱ID格式',
        recipe: null
      })
    }

    const category = parts[0]  // aquatic
    const dishName = parts.slice(1).join('-')  // 咖喱炒蟹
    console.log('📁 分类:', category, '菜谱名:', dishName)

    // 2. 构建菜谱文件夹路径
    const categoryPath = path.join(REAL_DISHES_PATH, category)
    const dishPath = path.join(categoryPath, dishName)
    console.log('📍 菜谱路径:', dishPath)

    // 3. 检查路径是否存在
    if (!await fs.pathExists(categoryPath)) {
      console.log('❌ 分类目录不存在:', categoryPath)
      return getTestRecipe(id, '分类目录不存在')
    }

    // 3️⃣ 尝试文件夹 or 单 md
    if (await fs.pathExists(dishPath)) {
          // 情况 A：文件夹存在
          return await parseRecipeFromPath(dishPath, category, dishName)
        }

        // 情况 B：尝试同名 md 文件
        const mdPath = path.join(categoryPath, `${dishName}.md`)
        if (await fs.pathExists(mdPath)) {
          console.log('✅ 找到单 md 菜谱文件:', mdPath)
          return await parseRecipeFromPath(mdPath, category, dishName)
        }

        // 情况 C：模糊匹配文件夹（保留你原来的逻辑）
        console.log('❌ 未直接找到菜谱，尝试模糊匹配文件夹...')
        try {
          const items = await fs.readdir(categoryPath, { withFileTypes: true })
          const folders = items.filter(item => item.isDirectory())

          const matchedFolder = folders.find(folder =>
            folder.name.includes(dishName) || dishName.includes(folder.name)
          )

          if (matchedFolder) {
            console.log(`✅ 模糊匹配到文件夹: ${matchedFolder.name}`)
            return await parseRecipeFromPath(
              path.join(categoryPath, matchedFolder.name),
              category,
              matchedFolder.name
            )
          }
        } catch (error) {
          console.error('读取分类目录失败:', error)
        }

        // 4️⃣ 都没找到 → fallback
        return getTestRecipe(id, '未找到菜谱文件或文件夹')


            // 4. 解析菜谱文件夹
            return await parseRecipeFromPath(dishPath, category, dishName)

          } catch (error) {
            console.error('❌ 【菜谱详情API】错误:', error)
            return getTestRecipe('error', String(error))
          }
    }

// 从指定路径解析菜谱
async function parseRecipeFromPath(dishPath: string, category: string, dishName: string) {
  console.log(`📂 开始解析菜谱文件夹: ${dishPath}`)

  try {
    // 1. 查找菜谱文件
    const { content, filePath } = await findRecipeFile(dishPath, dishName)
    if (!content) {
      console.log('❌ 未找到菜谱文件')
      return getTestRecipe(dishName, '未找到菜谱文件')
    }

    console.log(`✅ 找到菜谱文件: ${filePath}`)
    console.log(`📄 文件内容长度: ${content.length} 字符`)

    // 2. 解析菜谱内容
    const recipe = await parseRecipeContent(content, dishName, category, dishPath, filePath)

    if (!recipe) {
      console.log('⚠️ 解析菜谱部分失败，但返回基础信息')
      return NextResponse.json({
        success: true,
        recipe: {
          id: `${category}-${dishName}`,
          name: dishName,
          description: `${dishName}，美味的${category}菜`,
          category,
          difficulty: 'medium',
          cookingTime: 30,
          prepTime: 10,
          servings: 2,
          ingredients: [],
          steps: [],
          tags: [category],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      })
    }

    console.log(`✅ 成功解析菜谱: ${recipe.name}`)
    console.log(`🥦 食材数量: ${recipe.ingredients?.length || 0}`)
    console.log(`👨‍🍳 步骤数量: ${recipe.steps?.length || 0}`)

    // 3. 查找图片
    const imageFiles = await findImageFiles(dishPath)
    if (imageFiles.length > 0) {
      recipe.imageUrl = `/api/images/${category}/${dishName}/${imageFiles[0]}`
      console.log(`🖼️ 找到图片: ${recipe.imageUrl}`)
    }

    return NextResponse.json({
      success: true,
      recipe: recipe
    })

  } catch (error) {
    console.error('解析菜谱路径失败:', error)
    return getTestRecipe(dishName, String(error))
  }
}

// 改进的 findRecipeFile 函数
async function findRecipeFile(dishPath: string, dishName: string) {
  console.log(`🔍 在路径 ${dishPath} 中查找菜谱文件`)

  // 首先检查路径是否存在
  if (!await fs.pathExists(dishPath)) {
    console.log('❌ 路径不存在:', dishPath)
    return { content: '', filePath: '' }
  }

  // 检查是文件还是文件夹
  const stat = await fs.stat(dishPath)
  console.log(`📁 路径类型: ${stat.isDirectory() ? '文件夹' : '文件'}`)

  if (stat.isFile() && dishPath.toLowerCase().endsWith('.md')) {
    // 如果路径直接指向.md文件
    console.log('✅ 路径直接指向.md文件')
    try {
      const content = await fs.readFile(dishPath, 'utf-8')
      return { content, filePath: dishPath }
    } catch (error) {
      console.log('读取文件失败:', error)
      return { content: '', filePath: '' }
    }
  }

  if (stat.isDirectory()) {
    console.log('✅ 路径是文件夹，在文件夹中查找...')

    // 列出文件夹内容
    try {
      const files = await fs.readdir(dishPath)
      console.log(`📁 文件夹内容:`, files)

      // 先尝试可能的菜谱文件名
      const possibleFiles = [
        'recipe.md',
        'index.md',
        `${dishName}.md`,
        '菜谱.md',
        'details.md',
        'README.md',
        'readme.md',
        'RECIPE.md',
        `${dishName}.markdown`,
        'recipe.markdown',
        'index.markdown'
      ]

      for (const fileName of possibleFiles) {
        const filePath = path.join(dishPath, fileName)
        if (await fs.pathExists(filePath)) {
          console.log(`✅ 找到菜谱文件: ${fileName}`)
          try {
            const content = await fs.readFile(filePath, 'utf-8')
            return { content, filePath }
          } catch (error) {
            console.log(`读取文件失败 ${fileName}:`, error)
          }
        }
      }

      // 如果没有找到特定文件名，查找所有.md文件
      console.log('⚠️ 未找到标准文件名，查找所有.md文件...')
      for (const fileName of files) {
        if (fileName.toLowerCase().endsWith('.md') || fileName.toLowerCase().endsWith('.markdown')) {
          const filePath = path.join(dishPath, fileName)
          console.log(`尝试文件: ${fileName}`)
          try {
            const content = await fs.readFile(filePath, 'utf-8')
            console.log(`✅ 找到.md文件: ${fileName}`)
            return { content, filePath }
          } catch (error) {
            console.log(`读取文件失败 ${fileName}:`, error)
          }
        }
      }

      // 查找.txt文件
      console.log('⚠️ 未找到.md文件，查找.txt文件...')
      for (const fileName of files) {
        if (fileName.toLowerCase().endsWith('.txt')) {
          const filePath = path.join(dishPath, fileName)
          console.log(`尝试文件: ${fileName}`)
          try {
            const content = await fs.readFile(filePath, 'utf-8')
            console.log(`✅ 找到.txt文件: ${fileName}`)
            return { content, filePath }
          } catch (error) {
            console.log(`读取文件失败 ${fileName}:`, error)
          }
        }
      }

    } catch (error) {
      console.error('读取文件夹失败:', error)
    }
  }

  return { content: '', filePath: '' }
}

// 解析菜谱内容
async function parseRecipeContent(content: string, dishName: string, category: string, dishPath: string, filePath: string) {
  try {
    // 使用gray-matter解析Frontmatter
    let frontmatter: any = {}
    let markdownContent = content

    try {
      const parsed = matter(content)
      frontmatter = parsed.data
      markdownContent = parsed.content
      console.log('✅ 成功解析Frontmatter:', Object.keys(frontmatter))
    } catch (error) {
      console.log('⚠️ Frontmatter解析失败，使用纯Markdown解析')
    }

    // 构建菜谱对象
    const recipe: any = {
      id: `${category}-${dishName}`,
      name: frontmatter.name || dishName,
      description: frontmatter.description || `${dishName}，美味的${category}菜`,
      category: category,
      difficulty: frontmatter.difficulty || 'medium',
      cookingTime: frontmatter.cookingTime || frontmatter.time || 30,
      prepTime: frontmatter.prepTime || 10,
      servings: frontmatter.servings || 2,
      ingredients: [],
      steps: [],
      tags: frontmatter.tags || [category, '家常菜'],
      rating: frontmatter.rating,
      nutrition: frontmatter.nutrition,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    // 解析食材部分
    recipe.ingredients = parseIngredients(markdownContent, dishName)

    // 解析步骤部分
    recipe.steps = parseSteps(markdownContent)

    recipe.tips = parseTips(markdownContent)


    // 如果解析失败，尝试从Frontmatter中获取
    if (recipe.ingredients.length === 0 && frontmatter.ingredients) {
      recipe.ingredients = Array.isArray(frontmatter.ingredients)
        ? frontmatter.ingredients.map((ing: any, index: number) => ({
            id: `ingredient-${index + 1}`,
            name: ing.name || ing,
            amount: ing.amount || '适量',
            unit: ing.unit || ''
          }))
        : []
    }

    if (recipe.steps.length === 0 && frontmatter.steps) {
      recipe.steps = Array.isArray(frontmatter.steps)
        ? frontmatter.steps.map((step: any, index: number) => ({
            id: `step-${index + 1}`,
            stepNumber: index + 1,
            title: step.title || `步骤 ${index + 1}`,
            description: step.description || step
          }))
        : []
    }

    return recipe

  } catch (error) {
    console.error('解析菜谱内容失败:', error)
    return null
  }
}

function parseIngredients(markdownContent: string, dishName?: string) {
  const ingredients: any[] = []

  const match = markdownContent.match(
  /##\s*必备原料和工具\s*\n([\s\S]*?)(?=\n##|\n#|$)/i
)

  if (!match) return ingredients

  const lines = match[1]
    .split('\n')
    .map(l => l.trim())
    .filter(l => /^[^#\d]/.test(l))

  lines.forEach((line, index) => {
    const name = line.replace(/^-\s*/, '').trim()
    if (!name) return

    ingredients.push({
      id: `ingredient-${index + 1}`,
      name,
      amount: '适量',
      unit: '',
    })
  })

  return ingredients
}

//解析步骤
function parseSteps(markdown: string) {
  const steps: any[] = []

  const match = markdown.match(/##\s*(步骤|做法|操作)\s*\n([\s\S]*?)(?=\n##|\n#|$)/i)
  if (!match) return steps

  const lines = match[2]
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)

  let stepNumber = 1
  for (const line of lines) {
    const clean = line.replace(/^[-\d\.、]+\s*/, '')
    if (!clean) continue

    steps.push({
      id: `step-${stepNumber}`,
      stepNumber,
      title: `步骤 ${stepNumber}`,
      description: clean,
    })

    stepNumber++
  }

  return steps
}



function parseTips(markdown: string) {
  const tips: string[] = []

  const match = markdown.match(/##\s*(附加内容|小贴士|提示)\s*\n([\s\S]*?)(?=\n##|\n#|$)/i)
  if (!match) return tips

  match[2]
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .forEach(line => tips.push(line))

  return tips
}



// 查找图片文件
async function findImageFiles(folderPath: string) {
  try {
    const items = await fs.readdir(folderPath)
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg']

    return items.filter(item =>
      imageExtensions.some(ext => item.toLowerCase().endsWith(ext))
    )
  } catch (error) {
    console.error('查找图片失败:', error)
    return []
  }
}

// 测试菜谱数据
function getTestRecipe(id: string, reason: string) {
  console.log(`⚠️ 使用测试菜谱，原因: ${reason}`)

  const TEST_RECIPES = [
    {
      id: id,
      name: id.includes('-') ? id.split('-').slice(1).join('-') : id,
      description: `${id}，美味的菜肴`,
      category: id.includes('-') ? id.split('-')[0] : '家常菜',
      difficulty: "medium" as const,
      cookingTime: 30,
      prepTime: 10,
      servings: 2,
      ingredients: [
        { id: "1", name: "测试食材1", amount: "适量", unit: "" },
        { id: "2", name: "测试食材2", amount: "200", unit: "克" }
      ],
      steps: [
        {
          id: "1",
          stepNumber: 1,
          title: "准备食材",
          description: "准备好所有需要的食材"
        },
        {
          id: "2",
          stepNumber: 2,
          title: "开始烹饪",
          description: "按照步骤进行烹饪"
        }
      ],
      tags: ["测试", "菜谱"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ]

  return NextResponse.json({
    success: true,
    recipe: TEST_RECIPES[0],
    debug: { reason, requestedId: id }
  })
}