"""
AST View, Component & Route Blueprint Decompiler + Wave Classifier.
Parses NU-Front/main.py and all 157 NU-Front/src/**/*.py modules into:
- Structured per-module IR blueprints (parity/blueprints/<rel>.ir.json)
- Extracted route table (parity/routes-contract.json)
- Deterministic SHA-256 + Semantic AST fingerprints for Continuous Sync diffing
"""
from __future__ import annotations
import ast
import hashlib
import json
import re
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


OFFLINE_EXCLUDED_FILES = {
    "src/offline_courses_view.py",
    "src/offline_course_page.py",
    "src/download_manager.py",
    "src/local_db.py",
    "src/local_media_server.py",
    "src/progress_sync.py",
    "src/services/local_notification_service.py",
    "src/utils/db_manager.py",
    "src/utils/web_patch.py",
}

# Explicit mapping from NU-Front Python files -> (wave, target_web_path)
MODULE_WAVE_ROUTING: Dict[str, Tuple[str, str]] = {
    "main.py": ("checkpoint_1", "src/routes/+layout.svelte"),
    "src/Login.py": ("checkpoint_1", "src/routes/(public)/login/+page.svelte"),
    "src/signup.py": ("checkpoint_1", "src/routes/(public)/signup/+page.svelte"),
    "src/onboarding.py": ("checkpoint_1", "src/routes/(public)/onboarding/+page.svelte"),
    "src/components/onboarding_overlay.py": ("checkpoint_1", "src/routes/(public)/onboarding/+page.svelte"),
    "src/member_invite_view.py": ("checkpoint_1", "src/routes/(public)/accept-invite/[token]/+page.svelte"),
    "src/dashboard.py": ("checkpoint_1", "src/routes/(app)/dashboard/+page.svelte"),
    "src/components/bottom_appbar.py": ("checkpoint_1", "src/lib/components/shell/FloatingCapsuleNav.svelte"),
    "src/components/shimmer_skeletons.py": ("checkpoint_1", "src/lib/components/shell/RouteShimmerSkeleton.svelte"),
    "src/components/google_auth_button.py": ("checkpoint_1", "src/lib/components/ui/GoogleAuthButton.svelte"),
    "src/components/landing_navbar.py": ("checkpoint_1", "src/lib/components/shell/PublicNavbar.svelte"),
    "src/components/dashboard_card.py": ("checkpoint_1", "src/routes/(app)/dashboard/+page.svelte"),
    "src/components/dashboard_duo_section.py": ("checkpoint_1", "src/routes/(app)/dashboard/+page.svelte"),
    "src/components/next_best_action_card.py": ("checkpoint_1", "src/routes/(app)/dashboard/+page.svelte"),
    "src/components/quick_hub.py": ("checkpoint_1", "src/routes/(app)/dashboard/+page.svelte"),
    "src/components/enrolled_card.py": ("checkpoint_1", "src/routes/(app)/dashboard/+page.svelte"),
    "src/components/completed_card.py": ("checkpoint_1", "src/routes/(app)/dashboard/+page.svelte"),
    "src/components/notifications_drawer.py": ("checkpoint_1", "src/lib/components/modals/NotificationsDrawer.svelte"),
    "src/components/user_avatar.py": ("checkpoint_1", "src/lib/components/ui/UserAvatar.svelte"),
    "src/components/nu_coin_icon.py": ("checkpoint_1", "src/lib/components/ui/NuCoinIcon.svelte"),
    "src/components/badge_pill.py": ("checkpoint_1", "src/lib/components/ui/BadgePill.svelte"),
    "src/utils/theme_bridge.py": ("checkpoint_1", "src/lib/theme/theme.svelte.ts"),
    "src/theme/typography.py": ("checkpoint_1", "src/lib/theme/typography.generated.ts"),
    "src/theme/tactile_feedback.py": ("checkpoint_1", "src/app.css"),
    "src/theme/motion.py": ("checkpoint_1", "src/app.css"),
    "src/utils/quotes.py": ("checkpoint_1", "src/lib/utils/quotes.ts"),
    "src/utils/session_utils.py": ("checkpoint_1", "src/lib/services/auth-session.svelte.ts"),
    "src/services/auth_session.py": ("checkpoint_1", "src/lib/services/auth-session.svelte.ts"),
    "src/services/notification_service.py": ("checkpoint_1", "src/lib/services/notifications.svelte.ts"),

    # Wave 1B: Courses, Playlists, Lesson Player & Coding Playground
    "src/courses.py": ("wave_1b", "src/routes/(app)/courses/+page.svelte"),
    "src/course_view.py": ("wave_1b", "src/routes/(app)/courses/[course_id]/+page.svelte"),
    "src/course_page.py": ("wave_1b", "src/routes/(immersive)/courses/[course_id]/view/+page.svelte"),
    "src/course_stats.py": ("wave_1b", "src/routes/(app)/courses/[course_id]/stats/+page.svelte"),
    "src/playlist_view.py": ("wave_1b", "src/routes/(immersive)/playlists/[id]/+page.svelte"),
    "src/components/adaptive_video_player.py": ("wave_1b", "src/lib/components/player/AdaptiveVideoPlayer.svelte"),
    "src/components/lesson_audio_player.py": ("wave_1b", "src/lib/components/player/LessonAudioPlayer.svelte"),
    "src/components/need_help_drawer.py": ("wave_1b", "src/lib/components/player/AiTutorSidebar.svelte"),
    "src/components/coding_playground.py": ("wave_1b", "src/lib/components/player/CodingPlayground.svelte"),
    "src/components/course_tabs.py": ("wave_1b", "src/lib/components/courses/CourseTabs.svelte"),
    "src/components/course_card.py": ("wave_1b", "src/lib/components/courses/CourseCard.svelte"),
    "src/components/course_card_theme.py": ("wave_1b", "src/lib/components/courses/courseCardTheme.ts"),
    "src/components/playlist_card.py": ("wave_1b", "src/lib/components/courses/PlaylistCard.svelte"),
    "src/components/course_spaces_section.py": ("wave_1b", "src/lib/components/courses/CourseSpacesSection.svelte"),
    "src/utils/code_runner.py": ("wave_1b", "src/lib/workers/code-runner.worker.ts"),
    "src/utils/playground_templates.py": ("wave_1b", "src/lib/utils/playground-templates.ts"),
    "src/utils/youtube.py": ("wave_1b", "src/lib/utils/youtube.ts"),
    "src/services/ai_tutor_session.py": ("wave_1b", "src/lib/services/ai-tutor.svelte.ts"),

    # Wave 1C: Self-Study Cockpit, Flashcards, Quiz, CBT, Journals, Duo Partners & Marketplace
    "src/self_study.py": ("wave_1c", "src/routes/(app)/self-study/+page.svelte"),
    "src/components/study_flashcards.py": ("wave_1c", "src/lib/components/study/StudyFlashcards.svelte"),
    "src/components/study_quiz.py": ("wave_1c", "src/lib/components/study/StudyQuiz.svelte"),
    "src/components/study_exam.py": ("wave_1c", "src/lib/components/study/StudyExam.svelte"),
    "src/components/cbt_exam_engine.py": ("wave_1c", "src/lib/components/study/CbtExamEngine.svelte"),
    "src/components/cbt_setup_modal.py": ("wave_1c", "src/lib/components/study/CbtSetupModal.svelte"),
    "src/components/exam_calculator.py": ("wave_1c", "src/lib/components/study/ExamCalculator.svelte"),
    "src/components/journal_cockpit.py": ("wave_1c", "src/lib/components/study/JournalCockpit.svelte"),
    "src/components/create_journal_modal.py": ("wave_1c", "src/lib/components/study/CreateJournalModal.svelte"),
    "src/components/study_partner_cockpit.py": ("wave_1c", "src/lib/components/study/StudyPartnerCockpit.svelte"),
    "src/components/partner_challenge_modal.py": ("wave_1c", "src/lib/components/study/PartnerChallengeModal.svelte"),
    "src/components/study_marketplace.py": ("wave_1c", "src/lib/components/study/StudyMarketplace.svelte"),
    "src/components/study_pack_card.py": ("wave_1c", "src/lib/components/study/StudyPackCard.svelte"),
    "src/components/study_bundle_card.py": ("wave_1c", "src/lib/components/study/StudyBundleCard.svelte"),
    "src/components/deck_inspector.py": ("wave_1c", "src/lib/components/study/DeckInspector.svelte"),
    "src/components/study_ui.py": ("wave_1c", "src/lib/components/study/studyUi.ts"),

    # Wave 1D: Real-Time Nu-Chat, Network, Course Spaces & Monitored Cohort Exams
    "src/chat_view.py": ("wave_1d", "src/routes/(app)/nu-chat/+page.svelte"),
    "src/components/chat_attachment_sheet.py": ("wave_1d", "src/lib/components/chat/ChatAttachmentSheet.svelte"),
    "src/components/chat_commands.py": ("wave_1d", "src/lib/components/chat/chatCommands.ts"),
    "src/components/chat_message_actions.py": ("wave_1d", "src/lib/components/chat/ChatMessageActions.svelte"),
    "src/components/chat_quota_modal.py": ("wave_1d", "src/lib/components/chat/ChatQuotaModal.svelte"),
    "src/components/chat_reactions.py": ("wave_1d", "src/lib/components/chat/ChatReactions.svelte"),
    "src/components/chat_reply_bar.py": ("wave_1d", "src/lib/components/chat/ChatReplyBar.svelte"),
    "src/components/pulsing_typing_indicator.py": ("wave_1d", "src/lib/components/chat/PulsingTypingIndicator.svelte"),
    "src/network.py": ("wave_1d", "src/routes/(app)/network/+page.svelte"),
    "src/member_profile.py": ("wave_1d", "src/routes/(app)/member/[user_id]/+page.svelte"),
    "src/course_space_hub.py": ("wave_1d", "src/routes/(app)/spaces/[space_id]/+page.svelte"),
    "src/space_drill_runner_view.py": ("wave_1d", "src/routes/(immersive)/spaces/[space_id]/drills/[quiz_id]/+page.svelte"),
    "src/cohort_page.py": ("wave_1d", "src/routes/(app)/cohorts/[cohort_id]/+page.svelte"),
    "src/cohort_exam_view.py": ("wave_1d", "src/routes/(immersive)/cohorts/[cohort_id]/exams/[exam_id]/+page.svelte"),
    "src/components/cohort_exam_runner.py": ("wave_1d", "src/lib/components/cohorts/CohortExamRunner.svelte"),
    "src/components/learner_cohorts_hub.py": ("wave_1d", "src/lib/components/cohorts/LearnerCohortsHub.svelte"),

    # Wave 1E: Leaderboards, HTML5 Share Cards, Paystack Store, Profile & Notifications
    "src/leaderboards_view.py": ("wave_1e", "src/routes/(app)/leaderboards/+page.svelte"),
    "src/components/objectives_and_leaderboard_modal.py": ("wave_1e", "src/lib/components/gamification/ObjectivesModal.svelte"),
    "src/components/milestone_share_modal.py": ("wave_1e", "src/lib/components/gamification/MilestoneShareModal.svelte"),
    "src/components/streak_celebration_dialog.py": ("wave_1e", "src/lib/components/gamification/StreakCelebrationDialog.svelte"),
    "src/services/shareable_card_engine.py": ("wave_1e", "src/lib/services/shareable-card-canvas.ts"),
    "src/store_view.py": ("wave_1e", "src/routes/(app)/store/+page.svelte"),
    "src/profile.py": ("wave_1e", "src/routes/(app)/profile/+page.svelte"),
    "src/edit_profile.py": ("wave_1e", "src/routes/(app)/edit-profile/+page.svelte"),
    "src/notifications_view.py": ("wave_1e", "src/routes/(app)/notifications/+page.svelte"),
    "src/services/push_notification_service.py": ("wave_1e", "src/lib/services/web-push.ts"),

    # Wave 2: Tutor & Organisation Creator Studio
    "src/org_view.py": ("wave_2", "src/routes/(app)/organisations/+page.svelte"),
    "src/invite_members.py": ("wave_2", "src/routes/(app)/organisations/[org_id]/invite-members/+page.svelte"),
    "src/create_course.py": ("wave_2", "src/routes/(app)/create-course/+page.svelte"),
    "src/course_builder.py": ("wave_2", "src/routes/(app)/courses/[course_id]/manage/+page.svelte"),
    "src/course_settings.py": ("wave_2", "src/routes/(app)/courses/[course_id]/settings/+page.svelte"),
    "src/course_analytics.py": ("wave_2", "src/routes/(app)/organisations/[org_id]/courses/[course_id]/analytics/+page.svelte"),
    "src/create_playlist.py": ("wave_2", "src/routes/(app)/organisations/[org_id]/playlists/+page.svelte"),
    "src/playlist_builder.py": ("wave_2", "src/routes/(app)/playlists/[id]/build/+page.svelte"),
    "src/playlist_settings.py": ("wave_2", "src/routes/(app)/playlists/[id]/settings/+page.svelte"),
    "src/playlist_analytics.py": ("wave_2", "src/routes/(app)/playlists/[id]/analytics/+page.svelte"),
    "src/components/course_creation_studio.py": ("wave_2", "src/lib/components/studio/CourseCreationStudio.svelte"),
    "src/components/cohorts_hub.py": ("wave_2", "src/lib/components/studio/CohortsHub.svelte"),
    "src/components/question_curator_modal.py": ("wave_2", "src/lib/components/studio/QuestionCuratorModal.svelte"),
    "src/components/standard_create_modal.py": ("wave_2", "src/lib/components/studio/StandardCreateModal.svelte"),
    "src/components/org_course_card.py": ("wave_2", "src/lib/components/org/OrgCourseCard.svelte"),

    # Wave 3: Platform Super Admin
    "src/platform_admin_view.py": ("wave_3", "src/routes/(app)/platform-admin/+page.svelte"),
    "src/components/admin_system_panels.py": ("wave_3", "src/lib/components/admin/AdminSystemPanels.svelte"),
    "src/components/bundle_builder_modal.py": ("wave_3", "src/lib/components/admin/BundleBuilderModal.svelte"),
}


FLET_CONTROL_NAMES = {
    "View", "Container", "Row", "Column", "Stack", "ResponsiveRow", "ListView", "GridView",
    "Tabs", "Tab", "Card", "ExpansionTile", "Divider", "SafeArea",
    "Text", "Markdown", "Image", "Icon", "ProgressRing", "ProgressBar",
    "TextField", "Dropdown", "Checkbox", "Switch", "Slider", "RadioGroup",
    "Button", "ElevatedButton", "FilledButton", "OutlinedButton", "TextButton", "IconButton",
    "PopupMenuButton", "PopupMenuItem", "FloatingActionButton",
    "AlertDialog", "BottomSheet", "SnackBar", "Banner", "GestureDetector", "RefreshIndicator",
}


def classify_module(rel_posix: str) -> Tuple[str, str]:
    if rel_posix.endswith("__init__.py"):
        return ("shared_foundation", "(package marker)")
    if rel_posix in OFFLINE_EXCLUDED_FILES:
        return ("excluded_offline", "(excluded: native offline engine -> OfflineAppUpsellModal)")
    if rel_posix in MODULE_WAVE_ROUTING:
        return MODULE_WAVE_ROUTING[rel_posix]
    if rel_posix.startswith("src/requests/"):
        stem = Path(rel_posix).stem.replace("_", "-").lower()
        target = "src/lib/api/client.ts" if stem == "net" else f"src/lib/api/{stem}.ts"
        return ("checkpoint_1", target)
    if rel_posix.startswith("src/components/org/"):
        comp = "".join(p.capitalize() for p in Path(rel_posix).stem.split("_"))
        return ("wave_2", f"src/lib/components/org/{comp}.svelte")
    if rel_posix.startswith("src/utils/"):
        stem = Path(rel_posix).stem.replace("_", "-")
        return ("checkpoint_1", f"src/lib/utils/{stem}.ts")
    stem = Path(rel_posix).stem.replace("_", "-")
    return ("wave_1b", f"src/lib/components/{stem}.svelte")


def extract_routes_from_main(nu_front_root: Path) -> List[Dict[str, Any]]:
    main_py = nu_front_root / "main.py"
    if not main_py.exists():
        return []
    src = main_py.read_text(encoding="utf-8", errors="replace")
    routes: List[Dict[str, Any]] = []
    seen = set()

    # 1. troute.match("/...")
    for m in re.finditer(r'troute\.match\(\s*["\']([^"\']+)["\']\s*\)', src):
        r = m.group(1)
        if r not in seen:
            seen.add(r)
            routes.append(_describe_route(r))

    # 2. page.route == "/..." or clean_route == "/..." or in ("/", "/login")
    for m in re.finditer(r'(?:page\.route|clean_route)\s*(?:==|in)\s*(?:\(([^)]+)\)|["\']([^"\']+)["\'])', src):
        grp = m.group(1) or f'"{m.group(2)}"'
        for sub in re.finditer(r'["\'](/[^"\']*)["\']', grp):
            r = sub.group(1)
            if r not in seen:
                seen.add(r)
                routes.append(_describe_route(r))

    return sorted(routes, key=lambda x: x["flet_route"])


def _describe_route(route_str: str) -> Dict[str, Any]:
    is_offline = "offline" in route_str
    svelte_route = re.sub(r":([a-zA-Z0-9_]+)", r"[\1]", route_str)
    public_set = {"/", "/login", "/signup", "/onboarding", "/platform-admin", "/auth-callback"}
    is_public = route_str in public_set or route_str.startswith("/accept-invite")
    immersive = (
        route_str in ("/", "/login", "/signup", "/onboarding", "/offline")
        or route_str.startswith("/accept-invite/")
        or route_str.endswith("/view")
        or route_str.endswith("/offline")
        or (route_str.startswith("/playlists/") and not any(route_str.endswith(x) for x in ("/build", "/settings", "/analytics")))
        or "/exams/" in route_str
        or "/drills/" in route_str
    )
    return {
        "flet_route": route_str,
        "sveltekit_route": svelte_route,
        "is_public": is_public,
        "in_floating_capsule_shell": not immersive,
        "excluded_offline": is_offline,
    }


def extract_module_blueprint(nu_front_root: Path, py_path: Path) -> Dict[str, Any]:
    rel_posix = py_path.relative_to(nu_front_root).as_posix()
    raw_bytes = py_path.read_bytes()
    file_sha256 = hashlib.sha256(raw_bytes).hexdigest()
    source = raw_bytes.decode("utf-8", errors="replace")
    line_count = len(source.splitlines())

    tree = ast.parse(source, filename=rel_posix)
    wave, target_web_path = classify_module(rel_posix)

    functions_and_classes: List[Dict[str, Any]] = []
    controls_counter: Counter[str] = Counter()
    ui_strings: List[str] = []
    navigations: List[str] = []
    api_imports: List[str] = []
    offline_hooks: List[str] = []
    breakpoints: List[str] = []

    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            functions_and_classes.append({
                "kind": "async_def" if isinstance(node, ast.AsyncFunctionDef) else "def",
                "name": node.name,
                "args": [a.arg for a in node.args.args],
                "lineno": node.lineno,
            })
        elif isinstance(node, ast.ClassDef):
            methods = [n.name for n in node.body if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))]
            functions_and_classes.append({
                "kind": "class",
                "name": node.name,
                "methods": methods,
                "lineno": node.lineno,
            })

    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom) and node.module:
            if node.module.startswith("src.requests"):
                for alias in node.names:
                    api_imports.append(f"{node.module}.{alias.name}")
            elif any(x in node.module for x in ("local_db", "download_manager", "offline_course")):
                for alias in node.names:
                    offline_hooks.append(f"{node.module}.{alias.name}")

        elif isinstance(node, ast.Call):
            func_name = ""
            if isinstance(node.func, ast.Attribute):
                func_name = node.func.attr
            elif isinstance(node.func, ast.Name):
                func_name = node.func.id

            if func_name in FLET_CONTROL_NAMES:
                controls_counter[func_name] += 1

            if func_name in ("navigate", "go") and node.args:
                try:
                    nav_target = ast.unparse(node.args[0])
                    if nav_target not in navigations:
                        navigations.append(nav_target)
                except Exception:
                    pass

            if func_name in ("Text", "TextField", "FilledButton", "OutlinedButton", "TextButton", "ElevatedButton"):
                if node.args and isinstance(node.args[0], ast.Constant) and isinstance(node.args[0].value, str):
                    s = node.args[0].value.strip()
                    if 2 <= len(s) <= 160 and s not in ui_strings:
                        ui_strings.append(s)
                for kw in node.keywords:
                    if kw.arg in ("label", "hint_text", "tooltip", "title", "value") and isinstance(kw.value, ast.Constant) and isinstance(kw.value.value, str):
                        s = kw.value.value.strip()
                        if 2 <= len(s) <= 160 and s not in ui_strings:
                            ui_strings.append(s)

        elif isinstance(node, ast.Compare):
            try:
                cmp_src = ast.unparse(node)
                if any(tok in cmp_src for tok in ("width", "is_mobile", "is_compact")) and any(d in cmp_src for d in ("400", "600", "768", "800", "900", "920", "960", "1024")):
                    if cmp_src not in breakpoints:
                        breakpoints.append(cmp_src)
            except Exception:
                pass

    # Semantic fingerprint ignores pure comments/formatting so only real code/UI/API edits trigger resync
    semantic_payload = json.dumps({
        "defs": [(d["kind"], d["name"], d.get("args") or d.get("methods")) for d in functions_and_classes],
        "controls": sorted(controls_counter.items()),
        "apis": sorted(set(api_imports)),
        "navs": sorted(navigations),
        "copy_count": len(ui_strings),
        "copy_sample_hash": hashlib.sha256("\n".join(sorted(ui_strings)).encode("utf-8")).hexdigest(),
    }, sort_keys=True)
    semantic_hash = hashlib.sha256(semantic_payload.encode("utf-8")).hexdigest()

    return {
        "source_file": rel_posix,
        "line_count": line_count,
        "byte_size": len(raw_bytes),
        "sha256": file_sha256,
        "semantic_hash": semantic_hash,
        "wave": wave,
        "target_web_path": target_web_path,
        "top_level_definitions": functions_and_classes,
        "flet_controls": dict(controls_counter.most_common()),
        "api_dependencies": sorted(set(api_imports)),
        "offline_hooks_to_adapt": sorted(set(offline_hooks)),
        "route_navigations": navigations,
        "responsive_breakpoints": breakpoints[:25],
        "ui_copy_strings": ui_strings[:200],
        "total_ui_copy_strings": len(ui_strings),
    }
