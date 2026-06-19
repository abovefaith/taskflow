# 📋 TaskFlow - Modern Angular Testing Showcase (Vitest)

## 🎯 What This Project Demonstrates

This project is a comprehensive demonstration of unit testing in **Angular 18+** using **Vitest** (the default test runner for new Angular CLI projects).

### ✅ Testing Techniques Covered

| Topic | File | Description |
|-------|------|-------------|
| **Testing Services** | `task.service.spec.ts` | Testing Signals, computed values, and business logic |
| **Testing Components** | `task-list.spec.ts` | DOM interaction, user events, and state verification |
| **Testing Forms** | `add-task.spec.ts` | Testing form inputs, validation, and submission |
| **Testing Directives** | `highlight-complete.directive.spec.ts` | Testing attribute directives with DOM manipulation |
| **Testing Pipes** | `task-status.pipe.spec.ts` | Testing pure transformation pipes |
| **Control Flow Syntax** | `task-list.html` | Using `@for`, `@if`, and `@empty` |
| **Signal-Based State** | `task.service.ts` | Using `signal()`, `computed()`, and `effect()` |

## 🚀 Quick Start

```bash
# Clone the repository
git clone https://github.com/yourusername/taskflow.git

# Install dependencies
npm install

# Run tests
ng test

# Run tests with coverage
ng test --coverage
