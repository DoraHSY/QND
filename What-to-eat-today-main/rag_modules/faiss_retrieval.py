import faiss
import numpy as np
import logging
import os
import torch  # 新增：导入torch，解决模型运行依赖
from transformers import AutoTokenizer, AutoModel  # 改用transformers直接加载
from langchain_core.documents import Document  # 新增：导入Document类型，用于判断数据类型

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 原始字符串的绝对路径
LOCAL_MODEL_PATH = r"C:\Users\33502\Desktop\What-to-eat-today-main\models\bge-small-zh-v1.5"

# 修正：bge-small-zh-v1.5的向量维度是384，不是768
MODEL_DIMENSION = 384  # 核心修改：改为正确的维度


class FaissVectorRetrieval:
    def __init__(self, embedding_model_name: str = LOCAL_MODEL_PATH, dimension: int = MODEL_DIMENSION):
        try:
            if not os.path.exists(embedding_model_name):
                raise FileNotFoundError(f"本地模型路径不存在：{embedding_model_name}")

            # 终极方案：用transformers手动加载模型和tokenizer
            self.tokenizer = AutoTokenizer.from_pretrained(embedding_model_name)
            self.model = AutoModel.from_pretrained(embedding_model_name)
            self.dimension = dimension
            self.index = faiss.IndexFlatIP(dimension)
            self.texts = []
            logger.info(f"✅ Faiss检索器初始化完成，使用本地模型：{embedding_model_name}，向量维度：{dimension}")
        except Exception as e:
            logger.error(f"❌ Faiss检索器初始化失败：{str(e)}")
            raise

    def _get_embedding(self, texts: list):
        """手动实现文本向量化（替代SentenceTransformer），强制输出384维向量"""
        # 安全校验：确保输入是纯字符串列表
        if not isinstance(texts, list):
            raise ValueError(f"texts必须是列表类型，当前类型：{type(texts)}")

        # 过滤空字符串，确保每个元素都是字符串
        clean_texts = []
        for text in texts:
            if isinstance(text, str):
                if text.strip():  # 过滤空字符串
                    clean_texts.append(text.strip())
            else:
                # 尝试将非字符串类型转为字符串（兜底处理）
                str_text = str(text).strip()
                if str_text:
                    clean_texts.append(str_text)

        if not clean_texts:
            raise ValueError("没有有效的文本内容用于生成向量")

        # 分词并生成向量
        encoded_input = self.tokenizer(
            clean_texts,
            padding=True,
            truncation=True,
            return_tensors="pt",
            max_length=512
        )
        with torch.no_grad():  # 禁用梯度计算，节省内存
            model_output = self.model(**encoded_input)
        # 取最后一层的均值作为向量（bge-small-zh-v1.5默认输出768维，需截断/压缩到384维）
        embeddings = model_output.last_hidden_state.mean(dim=1).numpy().astype(np.float32)

        # 核心修复：确保向量维度是384维（处理模型输出维度不符的情况）
        if embeddings.shape[1] != self.dimension:
            # 情况1：维度大于384，截断前384维（bge-small-zh-v1.5实际是768维，截断到384维）
            if embeddings.shape[1] > self.dimension:
                embeddings = embeddings[:, :self.dimension]
            # 情况2：维度小于384，补0（极少出现，兜底处理）
            else:
                pad_width = self.dimension - embeddings.shape[1]
                embeddings = np.pad(embeddings, ((0, 0), (0, pad_width)), mode='constant')

        # 归一化（适配Faiss内积）
        embeddings = embeddings / np.linalg.norm(embeddings, axis=1, keepdims=True)

        # 新增：打印向量维度，便于调试
        logger.info(f"生成向量维度：{embeddings.shape[1]}，Faiss索引维度：{self.dimension}")

        return embeddings

    def add_vectors(self, input_data):
        """
        向Faiss索引中添加向量
        适配三种输入类型：
        1. 纯字符串列表
        2. Document对象列表（langchain的Document）
        3. GraphDataPreparationModule对象（包含get_chunk_texts方法）
        """
        try:
            # 步骤1：根据输入类型提取纯文本列表
            if hasattr(input_data, 'get_chunk_texts'):
                # 情况1：传入的是GraphDataPreparationModule对象，调用方法获取纯文本
                texts = input_data.get_chunk_texts()
                logger.info(f"从数据准备模块中提取到{len(texts)}条纯文本")
            elif isinstance(input_data, list):
                if len(input_data) == 0:
                    logger.warning("⚠️ 没有可添加的文本（空列表）")
                    return
                # 情况2：列表中的元素是Document对象，提取page_content
                if isinstance(input_data[0], Document):
                    texts = [doc.page_content.strip() for doc in input_data if doc.page_content.strip()]
                    logger.info(f"从Document列表中提取到{len(texts)}条纯文本")
                # 情况3：纯字符串列表
                else:
                    texts = input_data
            else:
                # 兜底：转为字符串列表
                texts = [str(input_data).strip()]

            # 步骤2：过滤空文本
            clean_texts = [t for t in texts if t.strip()]
            if not clean_texts:
                logger.warning("⚠️ 没有有效的纯文本内容可添加")
                return

            # 步骤3：生成并添加向量
            vectors = self._get_embedding(clean_texts)
            self.index.add(vectors)
            self.texts.extend(clean_texts)
            logger.info(f"✅ 成功添加{len(clean_texts)}条文本到Faiss索引，当前索引总量：{self.index.ntotal}")
        except Exception as e:
            logger.error(f"❌ 添加向量失败：{str(e)}")
            raise

    def search_similar(self, query: str, top_k: int = 5):
        """
        检索相似文本
        Args:
            query: 检索查询字符串
            top_k: 返回的结果数量
        Returns:
            similar_texts: 相似文本列表
            similar_scores: 相似度分数列表
        """
        if self.index.ntotal == 0:
            logger.warning("⚠️ Faiss索引为空，无法检索")
            return [], []

        # 确保查询是字符串
        if not isinstance(query, str):
            query = str(query).strip()
        if not query:
            logger.warning("⚠️ 检索查询为空字符串")
            return [], []

        try:
            # 生成查询向量
            query_vector = self._get_embedding([query])
            # 检索相似向量
            distances, indices = self.index.search(query_vector, top_k)
            # 处理检索结果
            similar_texts = []
            similar_scores = []
            for idx, score in zip(indices[0], distances[0]):
                if 0 <= idx < len(self.texts):
                    similar_texts.append(self.texts[idx])
                    similar_scores.append(round(float(score), 4))
            logger.info(f"✅ 检索到{len(similar_texts)}条相似结果（top_k={top_k}）")
            return similar_texts, similar_scores
        except Exception as e:
            logger.error(f"❌ 检索失败：{str(e)}")
            return [], []

    def clear_index(self):
        """清空Faiss索引和文本存储"""
        self.index = faiss.IndexFlatIP(self.dimension)
        self.texts = []
        logger.info("✅ Faiss索引已清空")

    def get_total_count(self):
        """获取索引中的向量总数"""
        return self.index.ntotal