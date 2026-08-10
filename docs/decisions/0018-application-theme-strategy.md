# 0018 Application Theme Strategy

Status: Accepted

The application uses a small custom provider for light, dark, and system theme preferences. It persists explicit choices in `localStorage`, follows `prefers-color-scheme` for system mode, and updates root HTML attributes after mount to avoid server access to browser APIs.
