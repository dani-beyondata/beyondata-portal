-- BeyonData · BI — DECOMISO de bi_dashboards (tabla legacy pre-multi-report)
-- El doc del dashboard vive ahora SOLO en bi_reports (por report). El tool ya no
-- lee ni escribe bi_dashboards (sin fallback). Córrelo en el SQL editor de Supabase.
--
-- OJO: si quedara algún dato ÚNICAMENTE en bi_dashboards que quieras conservar
-- (p.ej. la antigua 6ª página "Galería"), migra eso a un bi_reports ANTES de correr esto.
-- Borra la tabla y sus políticas/grants en cascada. Irreversible.

drop table if exists public.bi_dashboards cascade;
