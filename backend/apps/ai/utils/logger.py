"""
LangGraph Agent 프로젝트용 로깅 시스템
KST 시간대 지원 및 컬러 출력 기능 포함
"""

import logging
import os
import sys
from datetime import datetime
from typing import Dict
from zoneinfo import ZoneInfo


class ColoredFormatter(logging.Formatter):
    """컬러 출력을 위한 커스텀 포매터 (KST 시간대 지원)"""

    # ANSI 색상 코드
    COLORS = {
        "DEBUG": "\033[36m",  # Cyan
        "INFO": "\033[32m",  # Green
        "WARNING": "\033[33m",  # Yellow
        "ERROR": "\033[31m",  # Red
        "CRITICAL": "\033[35m",  # Magenta
    }
    RESET = "\033[0m"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # 환경변수로 시간대 설정 가능 (기본값: Asia/Seoul)
        self.timezone = ZoneInfo(os.getenv("TZ", "Asia/Seoul"))

    def formatTime(self, record, datefmt=None):
        """시간 포맷팅 (KST 적용)"""
        dt = datetime.fromtimestamp(record.created, tz=ZoneInfo("UTC"))
        kst_dt = dt.astimezone(self.timezone)

        if datefmt:
            formatted_time = kst_dt.strftime(datefmt)
            tz_name = kst_dt.tzname() if kst_dt.tzname() else "KST"
            return f"{formatted_time} {tz_name}"
        else:
            return kst_dt.isoformat()

    def format(self, record):
        # 로그 레벨에 따른 색상 적용
        log_color = self.COLORS.get(record.levelname, self.RESET)
        record.levelname = f"{log_color}{record.levelname}{self.RESET}"
        record.msg = f"{log_color}{record.msg}{self.RESET}"
        return super().format(record)


class LoggerManager:
    """로거 관리 싱글톤 클래스"""

    _instance = None
    _loggers: Dict[str, logging.Logger] = {}

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def _setup_logger(self, name: str) -> logging.Logger:
        """로거 설정"""
        logger = logging.getLogger(name)

        # 환경변수에서 로그 레벨 확인
        env_log_level = os.getenv("LOG_LEVEL", "INFO").upper()
        logger.setLevel(getattr(logging, env_log_level, logging.INFO))

        # 상위 로거로 전파 방지 (Django 핸들러와 중복 방지)
        logger.propagate = False

        # 이미 핸들러가 설정되어 있으면 중복 설정 방지
        if logger.handlers:
            return logger

        # 로그 포맷 정의
        log_format = "%(levelname)s - %(asctime)s - %(name)s:%(funcName)s:%(lineno)d - %(message)s"
        date_format = "%Y-%m-%d %H:%M:%S"

        # INFO, DEBUG, WARNING용 stdout 핸들러
        stdout_handler = logging.StreamHandler(sys.stdout)
        stdout_handler.setLevel(logging.DEBUG)
        stdout_handler.addFilter(lambda record: record.levelno < logging.ERROR)

        # ERROR, CRITICAL용 stderr 핸들러
        stderr_handler = logging.StreamHandler(sys.stderr)
        stderr_handler.setLevel(logging.ERROR)

        # 컬러 포맷터 적용
        formatter = ColoredFormatter(log_format, datefmt=date_format)
        stdout_handler.setFormatter(formatter)
        stderr_handler.setFormatter(formatter)

        # 핸들러 추가
        logger.addHandler(stdout_handler)
        logger.addHandler(stderr_handler)

        return logger

    def get_logger(self, name: str) -> logging.Logger:
        """로거 인스턴스 가져오기 (name 필수)"""
        if not name:
            raise ValueError(
                "Logger name is required. Please provide a name to identify where the logger is being used."
            )

        if name not in self._loggers:
            self._loggers[name] = self._setup_logger(name)

        return self._loggers[name]


# 싱글톤 매니저 인스턴스
_logger_manager = LoggerManager()


def get_logger(name: str) -> logging.Logger:
    """로거 인스턴스 가져오기

    Args:
        name: 로거 이름 (필수) - 호출하는 모듈/클래스 이름을 명시
              예: "agents.rag_agent", "tools.web_search", "api.main"

    Returns:
        로거 인스턴스

    Raises:
        ValueError: name이 빈 문자열이거나 None인 경우

    Example:
        ```python
        from src.utils.logger import get_logger

        logger = get_logger("agents.rag_agent")
        logger.info("RAG 에이전트 초기화 완료")

        # 터미널 출력을 파일로 저장하려면:
        # python main.py >> logs/app.log 2>&1
        ```
    """
    return _logger_manager.get_logger(name)
