#!/usr/bin/env python3
import unittest

from scripts.ui_tars.ui_tars_action_proxy import (
    AdapterError,
    parse_ui_tars_response,
    smart_resize,
    transform_text,
)


class UiTarsAdapterTests(unittest.TestCase):
    def test_qwen25_resize_matches_official_rule(self):
        self.assertEqual(smart_resize(940, 1280), (952, 1288))

    def test_click_absolute_pixels_to_canonical(self):
        envelope, meta = parse_ui_tars_response(
            "Thought: click the visible center\nAction: click(start_box='(644,476)')", 1280, 940
        )
        self.assertEqual(envelope["action"]["type"], "click")
        self.assertEqual((envelope["action"]["x"], envelope["action"]["y"]), (500, 500))
        self.assertEqual((meta["resized_width"], meta["resized_height"]), (1288, 952))

    def test_current_official_point_token_alias(self):
        envelope, _ = parse_ui_tars_response(
            "Thought: target\nAction: click(point='<point>322 238</point>')", 1280, 940
        )
        self.assertEqual((envelope["action"]["x"], envelope["action"]["y"]), (250, 250))

    def test_bbox_center_and_double_click(self):
        envelope, _ = parse_ui_tars_response(
            "Thought: open\nAction: left_double(start_box='(100,100,300,300)')", 1280, 940
        )
        self.assertEqual(envelope["action"]["click_count"], 2)
        self.assertEqual(envelope["action"]["button"], "left")

    def test_drag_mapping(self):
        envelope, _ = parse_ui_tars_response(
            "Thought: move\nAction: drag(start_point='(0,0)', end_point='(1288,952)')", 1280, 940
        )
        self.assertEqual(
            {key: envelope["action"][key] for key in ("startX", "startY", "endX", "endY")},
            {"startX": 0, "startY": 0, "endX": 1000, "endY": 1000},
        )

    def test_hotkey_mapping(self):
        envelope, _ = parse_ui_tars_response(
            "Thought: submit\nAction: hotkey(key='ctrl enter')", 1280, 940
        )
        self.assertEqual(envelope["action"]["key"], "Enter")
        self.assertEqual(envelope["action"]["modifiers"], ["Control"])

    def test_type_trailing_newline_is_explicitly_split(self):
        envelope, _ = parse_ui_tars_response(
            "Thought: type then submit later\nAction: type(content='hello\\n')", 1280, 940
        )
        self.assertEqual(envelope["action"]["text"], "hello")
        self.assertTrue(envelope["warnings"])

    def test_scroll_and_finish(self):
        scroll, _ = parse_ui_tars_response(
            "Thought: reveal\nAction: scroll(start_box='(644,476)', direction='down')", 1280, 940
        )
        self.assertEqual((scroll["action"]["deltaX"], scroll["action"]["deltaY"]), (0, 500))
        finish, _ = parse_ui_tars_response(
            "Thought: done\nAction: finished(content='confirmation visible')", 1280, 940
        )
        self.assertEqual(finish["action"]["status"], "success")

    def test_rejects_multiple_or_out_of_range_actions(self):
        with self.assertRaises(AdapterError):
            parse_ui_tars_response(
                "Thought: x\nAction: wait()\nAction: finished(content='x')", 1280, 940
            )
        with self.assertRaises(AdapterError):
            parse_ui_tars_response(
                "Thought: x\nAction: click(start_box='(2000,20)')", 1280, 940
            )

    def test_prompt_translation_preserves_history_and_task(self):
        source = """== TASK ==
Keep this exact task.
== DECISION RULES ==
2. Point coordinates are integers normalized to 0..1000 for each axis: x=0/1000 is the left/right edge and y=0/1000 is the top/bottom edge. Use the target center.

== OUTPUT ==
Return exactly one JSON object.

== ACTION HISTORY (1) ==
- step=1 | action=click | point=500,500
"""
        result = transform_text(source, 1288, 952)
        self.assertIn("Keep this exact task.", result)
        self.assertIn("Use ByteDance UI-TARS syntax exactly", result)
        self.assertNotIn("Return exactly one JSON object", result)
        self.assertIn("point_abs=644,476", result)


if __name__ == "__main__":
    unittest.main()
