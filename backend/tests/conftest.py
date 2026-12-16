"""Shared, isolated database setup for backend tests."""

import os

# Set this before importing app modules because the SQLAlchemy engine is
# created at import time. Keep test data separate from the local demo database.
os.environ["DATABASE_URL"] = "sqlite:///./test_workpodd_refunds.db"

import pytest

from app.seed import seed_database


@pytest.fixture(autouse=True)
def reset_test_database():
    """Start every test with a fresh set of deterministic demo customers."""
    seed_database()
    yield
