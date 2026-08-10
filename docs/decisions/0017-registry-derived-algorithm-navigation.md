# 0017 Registry-derived Algorithm Navigation

Status: Accepted

Algorithm lesson navigation should derive from the ordered registry. The generic algorithm package exposes metadata and order; the web layer converts ids to route hrefs. This prevents each lesson route from maintaining its own list and lets future categories reuse the same navigation model.
