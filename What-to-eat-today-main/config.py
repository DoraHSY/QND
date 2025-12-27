"""
基于图数据库的RAG系统配置文件（适配Faiss，移除Milvus）
"""

import os
from dataclasses import dataclass
from typing import Dict, Any
from dotenv import load_dotenv

# 关键：先加载.env文件，确保环境变量能被正确读取
load_dotenv()

@dataclass
class GraphRAGConfig:
    """基于图数据库的RAG系统配置类（适配Faiss向量检索）"""

    # Neo4j数据库配置
    neo4j_uri: str = os.getenv("NEO4J_URI", "bolt://localhost:7687")
    neo4j_user: str = os.getenv("NEO4J_USER", "neo4j")
    neo4j_password: str = os.getenv("NEO4J_PASSWORD")  # 仅读取.env中的密码，无默认值
    neo4j_database: str = os.getenv("NEO4J_DATABASE", "znxt")

    # Faiss配置（替换原Milvus配置）
    faiss_dimension: int = 384  # 对应BAAI/bge-small-zh-v1.5的向量维度（修正后的正确维度）
    faiss_index_type: str = os.getenv("FAISS_INDEX_TYPE", "IndexFlatIP")  # Faiss索引类型，默认内积

    # 模型配置
    embedding_model: str = os.getenv("EMBEDDING_MODEL", "BAAI/bge-small-zh-v1.5")
    llm_model: str = os.getenv("LLM_MODEL", "moonshot-v1-8k")

    # 检索配置（LightRAG Round-robin策略）
    top_k: int = 5

    # 生成配置
    temperature: float = 0.1
    max_tokens: int = 2048

    # 图数据处理配置
    chunk_size: int = 500
    chunk_overlap: int = 50
    max_graph_depth: int = 2  # 图遍历最大深度

    def __post_init__(self):
        """初始化后的处理：添加密码非空验证，防止配置缺失"""
        # 验证Neo4j密码是否读取成功，帮助排查问题
        if not self.neo4j_password:
            raise ValueError(
                "Neo4j密码未配置！请检查.env文件中的NEO4J_PASSWORD是否填写，"
                "或是否正确复制了.env.example为.env文件"
            )
        # 验证Faiss维度是否与嵌入模型匹配（可选，提示作用）
        if self.embedding_model == "BAAI/bge-small-zh-v1.5" and self.faiss_dimension != 384:
            print(f"警告：BAAI/bge-small-zh-v1.5的向量维度应为384，当前配置为{self.faiss_dimension}")
        pass

    @classmethod
    def from_dict(cls, config_dict: Dict[str, Any]) -> 'GraphRAGConfig':
        """从字典创建配置对象"""
        return cls(**config_dict)

    def to_dict(self) -> Dict[str, Any]:
        """转换为字典（移除原Milvus字段，添加Faiss字段）"""
        return {
            'neo4j_uri': self.neo4j_uri,
            'neo4j_user': self.neo4j_user,
            'neo4j_password': self.neo4j_password,
            'neo4j_database': self.neo4j_database,
            'faiss_dimension': self.faiss_dimension,
            'faiss_index_type': self.faiss_index_type,
            'embedding_model': self.embedding_model,
            'llm_model': self.llm_model,
            'top_k': self.top_k,
            'temperature': self.temperature,
            'max_tokens': self.max_tokens,
            'chunk_size': self.chunk_size,
            'chunk_overlap': self.chunk_overlap,
            'max_graph_depth': self.max_graph_depth
        }

# 默认配置实例
DEFAULT_CONFIG = GraphRAGConfig()