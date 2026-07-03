"""Small, explicit skill taxonomy used for deterministic matching.

The list intentionally favours precision over a large, opaque vocabulary. A production version
would version this taxonomy, keep aliases in a database, and capture feedback on false matches.
"""

from __future__ import annotations

SKILLS: dict[str, tuple[str, ...]] = {
    "Python": ("python",),
    "JavaScript": ("javascript", "ecmascript"),
    "TypeScript": ("typescript",),
    "React": ("react", "react.js", "reactjs"),
    "React Native": ("react native",),
    "Node.js": ("node.js", "nodejs", "node js"),
    "FastAPI": ("fastapi",),
    "Django": ("django",),
    "Flask": ("flask",),
    "Java": ("java",),
    "Spring Boot": ("spring boot",),
    "Go": ("golang", "go language"),
    "SQL": ("sql",),
    "PostgreSQL": ("postgres", "postgresql"),
    "MongoDB": ("mongodb", "mongo db"),
    "Redis": ("redis",),
    "GraphQL": ("graphql",),
    "REST APIs": ("rest api", "restful", "restful api", "rest apis"),
    "AWS": ("aws", "amazon web services"),
    "GCP": ("gcp", "google cloud"),
    "Azure": ("azure",),
    "Docker": ("docker", "containerisation", "containerization"),
    "Kubernetes": ("kubernetes", "k8s"),
    "Terraform": ("terraform",),
    "CI/CD": ("ci/cd", "continuous integration", "continuous delivery", "github actions", "gitlab ci"),
    "Testing": ("testing", "unit test", "unit tests", "pytest", "jest", "tdd"),
    "Observability": ("observability", "monitoring", "tracing", "opentelemetry", "datadog"),
    "Machine Learning": ("machine learning", "ml"),
    "LLMs": ("llm", "llms", "large language model", "large language models"),
    "RAG": ("rag", "retrieval augmented generation", "retrieval-augmented generation"),
    "Embeddings": ("embedding", "embeddings"),
    "Vector Databases": ("vector database", "vector databases", "vector db", "vector dbs", "pgvector", "pinecone", "weaviate", "qdrant"),
    "Prompt Engineering": ("prompt engineering", "prompt design"),
    "LangChain": ("langchain",),
    "Data Pipelines": ("data pipeline", "data pipelines", "etl", "elt"),
    "Kafka": ("kafka", "apache kafka"),
    "System Design": ("system design", "distributed systems", "architecture"),
    "Agile": ("agile", "scrum", "kanban"),
    "Stakeholder Management": ("stakeholder", "stakeholders", "cross-functional"),
    "Communication": ("communication", "communicate", "presented", "presentation"),
    "Leadership": ("leadership", "mentored", "managed", "led a team"),
}
