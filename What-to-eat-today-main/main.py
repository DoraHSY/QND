"""
基于图RAG的智能烹饪助手 - 主程序（适配Faiss，移除Milvus）
整合传统检索和图RAG检索，实现真正的图数据优势
"""

import os
import sys
import time
import logging
import torch
import numpy as np
from typing import List, Optional

# 设置日志
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# 添加当前目录到Python路径
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
from config import DEFAULT_CONFIG, GraphRAGConfig
from rag_modules import (
    GraphDataPreparationModule,
    GenerationIntegrationModule
)
# 导入Faiss检索模块，移除Milvus相关导入
from rag_modules.faiss_retrieval import FaissVectorRetrieval
from rag_modules.hybrid_retrieval import HybridRetrievalModule
from rag_modules.graph_rag_retrieval import GraphRAGRetrieval
from rag_modules.intelligent_query_router import IntelligentQueryRouter, QueryAnalysis
from rag_modules.session_cache_manager import SessionCacheManager
from rag_modules.web_service_handler import WebServiceHandler
from rag_modules.recipe_recommendation import RecipeRecommendationManager

# 加载环境变量
load_dotenv()

# ===================== 新增：配置本地模型路径（修改为原始字符串的绝对路径） =====================
# 核心修改：使用原始字符串（r开头）的绝对路径，避免Windows转义字符问题
# 请替换为你实际的模型文件夹路径（复制你的文件夹路径，前面加r）
LOCAL_MODEL_PATH = r"D:\DZ\What-to-eat-today-main\models\bge-small-zh-v1.5"

# 检查本地模型路径是否存在
if not os.path.exists(LOCAL_MODEL_PATH):
    raise FileNotFoundError(
        f"\n❌ 本地模型路径不存在：{LOCAL_MODEL_PATH}\n"
        "请确认：\n"
        "1. 已在项目根目录新建models/bge-small-zh-v1.5文件夹\n"
        "2. 已将所有模型文件放入该文件夹\n"
        "3. 路径中的文件夹名称没有拼写错误（包括大小写）"
    )

# ===================== 全局作用域：定义核心类（无嵌套，顶级缩进） =====================
class AdvancedGraphRAGSystem:
    """
    图RAG系统（适配Faiss向量检索）

    核心特性：
    1. 智能路由：自动选择最适合的检索策略
    2. 双引擎检索：传统混合检索 + 图RAG检索
    3. 图结构推理：多跳遍历、子图提取、关系推理
    4. 查询复杂度分析：深度理解用户意图
    5. 自适应学习：基于反馈优化系统性能
    """

    def __init__(self, config: Optional[GraphRAGConfig] = None):
        self.config = config or DEFAULT_CONFIG

        # 核心模块（替换Milvus为Faiss）
        self.data_module = None
        self.faiss_retriever = None  # Faiss向量检索器
        self.generation_module = None

        # 检索引擎
        self.traditional_retrieval = None
        self.graph_rag_retrieval = None
        self.query_router = None

        # 系统状态
        self.system_ready = False

        # 会话缓存管理器
        self.cache_manager = None

    def initialize_system(self):
        """初始化高级图RAG系统（替换Milvus为Faiss）"""
        logger.info("启动高级图RAG系统...")

        try:
            # 1. 数据准备模块
            print("初始化数据准备模块...")
            self.data_module = GraphDataPreparationModule(
                uri=self.config.neo4j_uri,
                user=self.config.neo4j_user,
                password=self.config.neo4j_password,
                database=self.config.neo4j_database
            )

            # 2. Faiss向量检索模块（修改：使用本地模型路径，替换配置文件中的在线模型）
            print("初始化Faiss向量检索器...")
            self.faiss_retriever = FaissVectorRetrieval(
                embedding_model_name=LOCAL_MODEL_PATH,  # 关键修改：使用原始字符串绝对路径
                dimension=self.config.faiss_dimension  # 从配置读取Faiss维度
            )

            # 3. 生成模块
            print("初始化生成模块...")
            self.generation_module = GenerationIntegrationModule(
                model_name=self.config.llm_model,
                temperature=self.config.temperature,
                max_tokens=self.config.max_tokens
            )

            # 4. 传统混合检索模块（核心修改：将faiss_module改为milvus_module，适配原HybridRetrievalModule参数）
            # 原因：原HybridRetrievalModule是为Milvus设计的，参数名是milvus_module，直接复用该参数名传入Faiss实例
            print("初始化传统混合检索...")
            self.traditional_retrieval = HybridRetrievalModule(
                config=self.config,
                milvus_module=self.faiss_retriever,  # 关键修改：替换为milvus_module（适配原参数名）
                data_module=self.data_module,
                llm_client=self.generation_module.client
            )

            # 5. 图RAG检索模块
            print("初始化图RAG检索引擎...")
            self.graph_rag_retrieval = GraphRAGRetrieval(
                config=self.config,
                llm_client=self.generation_module.client
            )

            # 6. 智能查询路由器
            print("初始化智能查询路由器...")
            self.query_router = IntelligentQueryRouter(
                traditional_retrieval=self.traditional_retrieval,
                graph_rag_retrieval=self.graph_rag_retrieval,
                llm_client=self.generation_module.client,
                config=self.config
            )

            # 7. 会话缓存管理器（核心修改：适配transformers的模型，手动实现embedding生成）
            print("初始化会话缓存管理器...")
            # 由于faiss_retriever现在用的是transformers，没有embedding_model属性，直接传入model和tokenizer
            self.cache_manager = SessionCacheManager(
                embedding_model=self.faiss_retriever  # 传入faiss_retriever实例，后续在缓存管理器中调用其_get_embedding方法
            )

            # 8. 菜谱推荐管理器
            print("初始化菜谱推荐管理器...")
            self.recipe_manager = RecipeRecommendationManager()

            # 9. Web服务处理器
            print("初始化Web服务处理器...")
            self.web_handler = WebServiceHandler(self)

            print("✅ 高级图RAG系统初始化完成！")

        except Exception as e:
            logger.error(f"系统初始化失败: {e}")
            raise

    def build_knowledge_base(self):
        """构建知识库（替换Milvus为Faiss）"""
        print("\n检查知识库状态...")

        try:
            # 检查Faiss索引是否有数据（替代原Milvus集合检查）
            if self.faiss_retriever.get_total_count() > 0:
                print("✅ 发现已存在的Faiss索引，尝试加载...")
                print("加载图数据以支持图检索...")
                self.data_module.load_graph_data()
                print("构建菜谱文档...")
                self.data_module.build_recipe_documents()
                print("进行文档分块...")
                chunks = self.data_module.chunk_documents(
                    chunk_size=self.config.chunk_size,
                    chunk_overlap=self.config.chunk_overlap
                )

                self._initialize_retrievers(chunks)
                return
            else:
                print("未找到已存在的Faiss索引，开始构建新的知识库...")

            # 从Neo4j加载图数据
            print("从Neo4j加载图数据...")
            self.data_module.load_graph_data()

            # 构建菜谱文档
            print("构建菜谱文档...")
            self.data_module.build_recipe_documents()

            # 进行文档分块
            print("进行文档分块...")
            chunks = self.data_module.chunk_documents(
                chunk_size=self.config.chunk_size,
                chunk_overlap=self.config.chunk_overlap
            )

            # 构建Faiss向量索引（替换原Milvus构建）
            print("构建Faiss向量索引...")
            self.faiss_retriever.add_vectors(chunks)
            if self.faiss_retriever.get_total_count() == 0:
                raise Exception("构建Faiss向量索引失败")

            # 初始化检索器
            self._initialize_retrievers(chunks)

            # 显示统计信息
            self._show_knowledge_base_stats()

            print("✅ 知识库构建完成！")

        except Exception as e:
            logger.error(f"知识库构建失败: {e}")
            raise

    def _initialize_retrievers(self, chunks: List = None):
        """初始化检索器"""
        print("初始化检索引擎...")

        # 如果没有chunks，从数据模块获取
        if chunks is None:
            chunks = self.data_module.chunks or []

        # 初始化传统检索器
        self.traditional_retrieval.initialize(chunks)

        # 初始化图RAG检索器
        self.graph_rag_retrieval.initialize()

        self.system_ready = True
        print("✅ 检索引擎初始化完成！")

    def _show_knowledge_base_stats(self):
        """显示知识库统计信息（替换Milvus为Faiss）"""
        print(f"\n知识库统计:")

        # 数据统计
        stats = self.data_module.get_statistics()
        print(f"   菜谱数量: {stats.get('total_recipes', 0)}")
        print(f"   食材数量: {stats.get('total_ingredients', 0)}")
        print(f"   烹饪步骤: {stats.get('total_cooking_steps', 0)}")
        print(f"   文档数量: {stats.get('total_documents', 0)}")
        print(f"   文本块数: {stats.get('total_chunks', 0)}")

        # Faiss统计（替换原Milvus统计）
        faiss_count = self.faiss_retriever.get_total_count()
        print(f"   向量索引: {faiss_count} 条记录")

        # 图RAG统计
        route_stats = self.query_router.get_route_statistics()
        print(f"   路由统计: 总查询 {route_stats.get('total_queries', 0)} 次")

        if stats.get('categories'):
            categories = list(stats['categories'].keys())[:10]
            print(f"   🏷️ 主要分类: {', '.join(categories)}")

    def ask_question_with_routing(self, question: str, stream: bool = False, explain_routing: bool = False):
        """
        智能问答：自动选择最佳检索策略
        """
        if not self.system_ready:
            raise ValueError("系统未就绪，请先构建知识库")

        print(f"\n❓ 用户问题: {question}")

        # 显示路由决策解释（可选）
        if explain_routing:
            explanation = self.query_router.explain_routing_decision(question)
            print(explanation)

        start_time = time.time()

        try:
            # 1. 智能路由检索
            print("执行智能查询路由...")
            relevant_docs, analysis = self.query_router.route_query(question, self.config.top_k)

            # 2. 显示路由信息
            strategy_icons = {
                "hybrid_traditional": "🔍",
                "graph_rag": "🕸️",
                "combined": "🔄"
            }
            strategy_icon = strategy_icons.get(analysis.recommended_strategy.value, "❓")
            print(f"{strategy_icon} 使用策略: {analysis.recommended_strategy.value}")
            print(f"📊 复杂度: {analysis.query_complexity:.2f}, 关系密集度: {analysis.relationship_intensity:.2f}")

            # 3. 显示检索结果信息
            if relevant_docs:
                doc_info = []
                for doc in relevant_docs:
                    recipe_name = doc.metadata.get('recipe_name', '未知内容')
                    search_type = doc.metadata.get('search_type', doc.metadata.get('route_strategy', 'unknown'))
                    score = doc.metadata.get('final_score', doc.metadata.get('relevance_score', 0))
                    doc_info.append(f"{recipe_name}({search_type}, {score:.3f})")

                print(f"📋 找到 {len(relevant_docs)} 个相关文档: {', '.join(doc_info[:3])}")
                if len(doc_info) > 3:
                    print(f"    等 {len(relevant_docs)} 个结果...")
            else:
                return "抱歉，没有找到相关的烹饪信息。请尝试其他问题。"

            # 4. 生成回答
            print("🎯 智能生成回答...")

            if stream:
                try:
                    for chunk_text in self.generation_module.generate_adaptive_answer_stream(question, relevant_docs):
                        print(chunk_text, end="", flush=True)
                    print("\n")
                    result = "流式输出完成"
                except Exception as stream_error:
                    logger.error(f"流式输出过程中出现错误: {stream_error}")
                    print(f"\n⚠️ 流式输出中断，切换到标准模式...")
                    # 使用非流式作为后备
                    result = self.generation_module.generate_adaptive_answer(question, relevant_docs)
            else:
                result = self.generation_module.generate_adaptive_answer(question, relevant_docs)

            # 5. 性能统计
            end_time = time.time()
            print(f"\n⏱️ 问答完成，耗时: {end_time - start_time:.2f}秒")

            return result, analysis

        except Exception as e:
            logger.error(f"问答处理失败: {e}")
            return f"抱歉，处理问题时出现错误：{str(e)}", None

    def _get_query_embedding(self, query: str):
        """获取查询的向量表示（核心修改：适配transformers的模型，调用faiss_retriever的_get_embedding方法）"""
        try:
            # 调用faiss_retriever的手动向量化方法，替代原SentenceTransformer的encode
            embedding = self.faiss_retriever._get_embedding([query])[0]
            return embedding
        except Exception as e:
            logger.warning(f"获取查询向量失败: {e}")
            return None

    def run_web_service(self):
        """运行Web服务模式"""
        if not self.system_ready:
            print("❌ 系统未就绪，请先构建知识库")
            return

        try:
            # 使用Web服务处理器设置Flask应用
            app = self.web_handler.setup_flask_app()
            if not app:
                print("❌ Flask应用初始化失败")
                return

            print("🚀 启动Web服务...")
            print(f"📊 健康检查: http://localhost:8000/health")
            print(f"💬 聊天API: http://localhost:8000/api/chat")
            print(f"🌊 流式聊天: http://localhost:8000/api/chat/stream")
            print(f"🍽️ 菜谱推荐: http://localhost:8000/api/recipes/recommendations")
            print(f"📖 菜谱详情: http://localhost:8000/api/recipes/<recipe_id>")
            print(f"📈 统计信息: http://localhost:8000/api/stats")
            print("=" * 50)

            # 启动Flask应用
            app.run(host='0.0.0.0', port=8000, debug=False)

        except Exception as e:
            logger.error(f"Web服务启动失败: {e}")
            print(f"❌ Web服务启动失败: {e}")

    def _cleanup(self):
        """清理资源（适配Faiss，移除Milvus清理）"""
        if self.data_module:
            self.data_module.close()
        if self.traditional_retrieval:
            self.traditional_retrieval.close()
        if self.graph_rag_retrieval:
            self.graph_rag_retrieval.close()
        # Faiss无需显式关闭，可选清空索引
        if self.faiss_retriever:
            self.faiss_retriever.clear_index()

# ===================== 全局作用域：定义main函数（与类同级，无嵌套） =====================
def main():
    """主函数"""
    try:
        print("启动高级图RAG系统...")

        # 创建高级图RAG系统实例
        rag_system = AdvancedGraphRAGSystem()

        # 初始化系统
        rag_system.initialize_system()

        # 构建知识库
        rag_system.build_knowledge_base()

        # 启动Web服务（Docker环境）
        rag_system.run_web_service()

    except Exception as e:
        logger.error(f"系统运行失败: {e}")
        import traceback
        traceback.print_exc()
        print(f"\n❌ 系统错误: {e}")

# ===================== 执行主函数 =====================
if __name__ == "__main__":
    main()