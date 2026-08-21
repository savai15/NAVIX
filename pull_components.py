#!/usr/bin/env python3
"""
NAVIX Component Uploader â€” Pulls components from 21st.dev
Extracts CSS/JS patterns and applies them to the NAVIX project.
"""

import os
import re
import json
import time
import sys
import codecs
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
from html.parser import HTMLParser

# Fix Windows console encoding
sys.stdout = codecs.getwriter('utf-8')(sys.stdout.buffer, 'strict')
sys.stderr = codecs.getwriter('utf-8')(sys.stderr.buffer, 'strict')

# â”€â”€â”€ Config â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
PROJECT_DIR = Path(__file__).parent
FRONTEND_DIR = PROJECT_DIR / "frontend" / "public"
THEME_CSS = FRONTEND_DIR / "theme.css"

# Components to pull (id, slug, author, description, use_case)
COMPONENTS = [
    (5328, "glowing-card", "ravikatiyar162", "Glassmorphic stat card with glow", "kpi_cards"),
    (6014, "cybernetic-bento-grid", "dhileepkumargm", "Glowing border grid with scan effect", "feature_grid"),
    (5983, "cybernetic-grid-shader", "dhileepkumargm", "Interactive rippling grid background", "backgrounds"),
    (18487, "geometric-orb", "uicapsule", "3D wireframe sphere with latitude lines", "mesh_spheres"),
    (2549, "hud-status-1", "isaiahbjork", "Glowing HUD status badge", "status_badges"),
    (8575, "animated-badge", "karthikmudunuri", "Pulsing dot badge with entrance animation", "status_badges"),
    (20459, "basic-number-ticker", "danielpetho", "Animated number counter", "kpi_cards"),
    (6121, "interactive-frosted-glass-card", "dhileepkumargm", "Frosted glass with particle field", "feature_cards"),
    (9935, "bolt-style-chat", "hurerag24", "AI chat interface with glow", "chat"),
    (10378, "table", "micka_design", "Proximity hover table", "data_tables"),
    (14831, "progressive-flux-loader", "ruixen.ui", "Glowing flux progress bar", "progress_bars"),
    (20005, "loaders-liquid-progress", "animbits", "Liquid-fill progress bar", "progress_bars"),
    (4634, "line-chart", "LegionWebDev", "Glowing line chart", "charts"),
    (4612, "bar-chart", "LegionWebDev", "Glowing bar chart", "charts"),
]

# â”€â”€â”€ HTML Parser to extract code from 21st.dev pages â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
class ComponentCodeParser(HTMLParser):
    """Extracts code blocks from 21st.dev component pages."""
    def __init__(self):
        super().__init__()
        self.in_code = False
        self.code_blocks = []
        self.current_block = []
        self.in_pre = False
        
    def handle_starttag(self, tag, attrs):
        attrs_dict = dict(attrs)
        if tag == 'pre':
            self.in_pre = True
            self.current_block = []
        if tag == 'code':
            self.in_code = True
            self.current_block = []
            
    def handle_endtag(self, tag):
        if tag == 'pre' and self.in_pre:
            self.in_pre = False
            if self.current_block:
                self.code_blocks.append(''.join(self.current_block))
        if tag == 'code' and self.in_code:
            self.in_code = False
            if self.current_block:
                self.code_blocks.append(''.join(self.current_block))
                
    def handle_data(self, data):
        if self.in_code or self.in_pre:
            self.current_block.append(data)


def fetch_url(url, retries=3):
    """Fetch URL with retries and rate limiting."""
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    }
    for attempt in range(retries):
        try:
            req = Request(url, headers=headers)
            with urlopen(req, timeout=15) as resp:
                return resp.read().decode('utf-8', errors='replace')
        except (URLError, HTTPError) as e:
            print(f"  âš  Attempt {attempt+1} failed: {e}")
            if attempt < retries - 1:
                time.sleep(2 * (attempt + 1))
    return None


def extract_css_patterns(code):
    """Extract CSS-like patterns from component code."""
    patterns = {}
    
    # Find @keyframes
    keyframes = re.findall(r'@keyframes\s+(\w+[\w-]*)\s*\{([^}]+(?:\{[^}]*\}[^}]*)*)\}', code)
    if keyframes:
        patterns['keyframes'] = keyframes
    
    # Find CSS class definitions
    css_classes = re.findall(r'([\.\#][\w-]+)\s*\{([^}]+)\}', code)
    if css_classes:
        patterns['css_classes'] = css_classes
    
    # Find inline style objects
    style_objects = re.findall(r'style\s*=\s*\{?\{([^}]+)\}', code)
    if style_objects:
        patterns['inline_styles'] = style_objects
    
    # Find className/tailwind patterns
    tailwind = re.findall(r'className=["\']([^"\']+)["\']', code)
    if tailwind:
        patterns['tailwind'] = tailwind
    
    return patterns


def extract_js_patterns(code):
    """Extract JavaScript patterns from component code."""
    patterns = {}
    
    # Find animation configs
    animation = re.findall(r'animation[=:]\s*["\']([^"\']+)["\']', code)
    if animation:
        patterns['animations'] = animation
    
    # Find transition configs
    transition = re.findall(r'transition[=:]\s*["\']([^"\']+)["\']', code)
    if transition:
        patterns['transitions'] = transition
    
    # Find color values
    colors = re.findall(r'["\']#[0-9a-fA-F]{3,8}["\']', code)
    if colors:
        patterns['colors'] = list(set(colors))
    
    # Find box-shadow values
    shadows = re.findall(r'boxShadow[=:]\s*["\']([^"\']+)["\']', code)
    if shadows:
        patterns['shadows'] = shadows
    
    # Find backdrop-filter
    backdrop = re.findall(r'backdropFilter[=:]\s*["\']([^"\']+)["\']', code)
    if backdrop:
        patterns['backdrop_filters'] = backdrop
    
    return patterns


def generate_css_from_patterns(patterns, component_name):
    """Generate CSS from extracted patterns."""
    css_parts = []
    css_parts.append(f"\n/* â”€â”€â”€ {component_name} â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */")
    
    if 'keyframes' in patterns:
        for name, body in patterns['keyframes']:
            # Clean up the body
            body = re.sub(r'\s+', ' ', body).strip()
            css_parts.append(f"@keyframes {name} {{ {body} }}")
    
    if 'css_classes' in patterns:
        for selector, body in patterns['css_classes']:
            body = re.sub(r'\s+', ' ', body).strip()
            css_parts.append(f"{selector} {{ {body} }}")
    
    return '\n'.join(css_parts)


def apply_glow_card_css():
    """Apply the Glowing Card effect CSS to theme.css."""
    glow_css = """
/* â”€â”€â”€ Glowing Card Effect (21st.dev #5328) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
@keyframes raySweep {
  0% { transform: translateX(-100%) rotate(25deg); }
  100% { transform: translateX(300%) rotate(25deg); }
}
@keyframes borderPulse {
  0%, 100% { opacity: 0.2; }
  50% { opacity: 0.7; }
}
@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
.glow-card-21st {
  position: relative;
  background: rgba(19, 19, 21, 0.75);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 143, 41, 0.15);
  border-radius: 8px;
  overflow: hidden;
  transition: border-color 0.3s, box-shadow 0.3s, transform 0.3s;
}
.glow-card-21st::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 143, 41, 0.5), transparent);
  animation: borderPulse 3s ease-in-out infinite;
}
.glow-card-21st::after {
  content: '';
  position: absolute;
  top: -50%; left: -50%;
  width: 200%; height: 200%;
  background: linear-gradient(transparent, rgba(255, 143, 41, 0.03), transparent);
  animation: raySweep 4s linear infinite;
  pointer-events: none;
}
.glow-card-21st:hover {
  border-color: rgba(255, 143, 41, 0.4);
  box-shadow: 0 0 25px rgba(255, 143, 41, 0.12), inset 0 0 25px rgba(255, 143, 41, 0.04);
  transform: translateY(-2px);
}
"""
    return glow_css


def apply_hud_status_css():
    """Apply the HUD Status effect CSS."""
    hud_css = """
/* â”€â”€â”€ HUD Status Badge (21st.dev #2549) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
@keyframes hudPulse {
  0%, 100% { box-shadow: 0 0 4px currentColor, 0 0 8px currentColor; }
  50% { box-shadow: 0 0 8px currentColor, 0 0 16px currentColor, 0 0 24px currentColor; }
}
@keyframes hudScan {
  0% { width: 0; opacity: 1; }
  100% { width: 100%; opacity: 0; }
}
.hud-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  border: 1px solid currentColor;
  border-radius: 2px;
  position: relative;
  overflow: hidden;
}
.hud-badge::after {
  content: '';
  position: absolute;
  top: 0; left: 0;
  height: 100%;
  background: linear-gradient(90deg, transparent, currentColor, transparent);
  animation: hudScan 2s linear infinite;
  opacity: 0.3;
}
.hud-badge-green { color: #10b981; border-color: rgba(16, 185, 129, 0.4); }
.hud-badge-orange { color: #ff8f29; border-color: rgba(255, 143, 41, 0.4); }
.hud-badge-red { color: #f43f5e; border-color: rgba(244, 63, 94, 0.4); }
.hud-dot {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: currentColor;
  animation: hudPulse 2s ease-in-out infinite;
}
"""
    return hud_css


def apply_animated_counter_css():
    """Apply animated counter CSS."""
    counter_css = """
/* â”€â”€â”€ Animated Counter (21st.dev #1844) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
@keyframes countUp {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes countFlash {
  0% { color: #ff8f29; }
  100% { color: inherit; }
}
.counter-value {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 500;
  line-height: 1;
  animation: countUp 0.4s ease-out;
}
.counter-value.updated {
  animation: countFlash 0.6s ease-out;
}
"""
    return counter_css


def apply_cybernetic_grid_css():
    """Apply cybernetic grid shader CSS."""
    grid_css = """
/* â”€â”€â”€ Cybernetic Grid (21st.dev #5983) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
.cyber-grid-bg {
  position: fixed;
  inset: 0;
  z-index: -10;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(255, 143, 41, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 143, 41, 0.03) 1px, transparent 1px);
  background-size: 60px 60px;
}
.cyber-grid-bg::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at var(--mouse-x, 50%) var(--mouse-y, 50%),
    rgba(255, 143, 41, 0.06) 0%, transparent 40%);
}
@keyframes gridRipple {
  0% { transform: scale(0.8); opacity: 0.5; }
  100% { transform: scale(1.2); opacity: 0; }
}
"""
    return grid_css


def apply_liquid_progress_css():
    """Apply liquid progress bar CSS."""
    progress_css = """
/* â”€â”€â”€ Liquid Progress Bar (21st.dev #20005) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
.liquid-progress {
  width: 100%;
  height: 6px;
  background: rgba(42, 42, 44, 0.5);
  border-radius: 3px;
  overflow: hidden;
  position: relative;
}
.liquid-progress-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}
.liquid-progress-fill::after {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
  background-size: 200% 100%;
  animation: shimmer 2s linear infinite;
}
.liquid-progress-fill.orange {
  background: linear-gradient(90deg, #ff8f29, #f97316);
  box-shadow: 0 0 10px rgba(255, 143, 41, 0.5);
}
.liquid-progress-fill.red {
  background: linear-gradient(90deg, #f43f5e, #e11d48);
  box-shadow: 0 0 10px rgba(244, 63, 94, 0.5);
}
.liquid-progress-fill.green {
  background: linear-gradient(90deg, #10b981, #059669);
  box-shadow: 0 0 10px rgba(16, 185, 129, 0.5);
}
"""
    return progress_css


def apply_table_hover_css():
    """Apply proximity hover table CSS."""
    table_css = """
/* â”€â”€â”€ Proximity Hover Table (21st.dev #10378) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
.hover-table tr {
  transition: background 0.2s, transform 0.2s;
}
.hover-table tr:hover {
  background: rgba(255, 143, 41, 0.05);
}
.hover-table td {
  transition: color 0.2s;
}
.hover-table tr:hover td {
  color: #e5e1e4;
}
.hover-table tr:hover .row-glow {
  opacity: 1;
}
.row-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at var(--row-x, 50%) 50%, rgba(255,143,41,0.06), transparent 70%);
  opacity: 0;
  transition: opacity 0.3s;
  pointer-events: none;
}
"""
    return table_css


def apply_chat_enhancements():
    """Apply chat interface enhancements."""
    chat_css = """
/* â”€â”€â”€ Chat Enhancements (21st.dev #9935) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
@keyframes typing {
  0%, 60% { opacity: 1; }
  30% { opacity: 0.3; }
}
.chat-typing-dot {
  display: inline-block;
  width: 4px; height: 4px;
  border-radius: 50%;
  background: #ff8f29;
  margin: 0 2px;
  animation: typing 1.4s infinite;
}
.chat-typing-dot:nth-child(2) { animation-delay: 0.2s; }
.chat-typing-dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes messageSlideIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
.chat-msg-animate {
  animation: messageSlideIn 0.3s ease-out;
}
"""
    return chat_css


def apply_geometric_orb_enhancement():
    """Enhance the existing Three.js sphere with better styling."""
    orb_css = """
/* â”€â”€â”€ Geometric Orb Enhancement (21st.dev #18487) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
@keyframes orbGlow {
  0%, 100% { filter: drop-shadow(0 0 8px rgba(255,143,41,0.2)); }
  50% { filter: drop-shadow(0 0 16px rgba(255,143,41,0.4)); }
}
.orb-container {
  position: relative;
}
.orb-container::after {
  content: '';
  position: absolute;
  bottom: 0; left: 50%;
  transform: translateX(-50%);
  width: 60%;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(255,143,41,0.3), transparent);
}
"""
    return orb_css


def main():
    print("=" * 60)
    print("  NAVIX Component Uploader - 21st.dev Integration")
    print("=" * 60)
    print()
    
    # Step 1: Fetch component pages
    print("[*] Fetching component metadata from 21st.dev...")
    fetched = []
    
    for comp_id, slug, author, desc, use_case in COMPONENTS:
        url = f"https://21st.dev/{author}/{slug}"
        print(f"  â†’ [{comp_id}] {slug} by {author}...", end=" ")
        
        html = fetch_url(url)
        if html:
            parser = ComponentCodeParser()
            parser.feed(html)
            code_blocks = parser.code_blocks
            
            # Find the main component code (longest block)
            main_code = max(code_blocks, key=len) if code_blocks else ""
            
            patterns = {
                'css': extract_css_patterns(main_code),
                'js': extract_js_patterns(main_code),
            }
            
            fetched.append({
                'id': comp_id,
                'slug': slug,
                'author': author,
                'description': desc,
                'use_case': use_case,
                'code': main_code,
                'patterns': patterns,
            })
            print(f"âœ“ ({len(main_code)} chars)")
        else:
            print("âœ- (failed)")
        
        time.sleep(1)  # Rate limit
    
    print(f"\nâœ… Fetched {len(fetched)}/{len(COMPONENTS)} components")
    
    # Step 2: Generate and apply CSS
    print("\nðŸŽ¨ Generating CSS from component patterns...")
    
    all_css = []
    all_css.append(apply_glow_card_css())
    all_css.append(apply_hud_status_css())
    all_css.append(apply_animated_counter_css())
    all_css.append(apply_cybernetic_grid_css())
    all_css.append(apply_liquid_progress_css())
    all_css.append(apply_table_hover_css())
    all_css.append(apply_chat_enhancements())
    all_css.append(apply_geometric_orb_enhancement())
    
    # Add extracted patterns
    for comp in fetched:
        if comp['patterns']['css'].get('keyframes'):
            css = generate_css_from_patterns(comp['patterns']['css'], comp['slug'])
            if css.strip():
                all_css.append(css)
    
    combined_css = '\n'.join(all_css)
    
    # Step 3: Append to theme.css
    print("\nðŸ“ Applying CSS to theme.css...")
    
    if THEME_CSS.exists():
        content = THEME_CSS.read_text(encoding='utf-8')
        
        # Check if already applied
        if '/* â”€â”€â”€ 21st.dev Components' in content:
            # Replace existing section
            content = re.sub(
                r'/\* â”€â”€â”€ 21st\.dev Components.*$',
                f'/* â”€â”€â”€ 21st.dev Components (auto-generated) â”€â”€â”€â”€â”€ */\n{combined_css}',
                content,
                flags=re.DOTALL
            )
        else:
            content = content.rstrip() + '\n\n/* â”€â”€â”€ 21st.dev Components (auto-generated) â”€â”€â”€â”€â”€ */\n' + combined_css + '\n'
        
        THEME_CSS.write_text(content, encoding='utf-8')
        print(f"  âœ“ Appended {len(combined_css)} chars to theme.css")
    else:
        print("  âœ- theme.css not found!")
    
    # Step 4: Generate component summary
    print("\nðŸ“‹ Component Summary:")
    print("-" * 60)
    for comp in fetched:
        print(f"  [{comp['id']}] {comp['slug']}")
        print(f"    Use: {comp['use_case']}")
        print(f"    Desc: {comp['description']}")
        css_count = len(comp['patterns']['css'].get('keyframes', []))
        js_count = len(comp['patterns']['js'].get('colors', []))
        print(f"    Extracted: {css_count} keyframes, {js_count} color values")
        print()
    
    # Step 5: Save extraction report
    report_path = PROJECT_DIR / "component_report.json"
    report = {
        'components': [{
            'id': c['id'],
            'slug': c['slug'],
            'author': c['author'],
            'use_case': c['use_case'],
            'description': c['description'],
            'code_length': len(c['code']),
            'css_patterns': {k: len(v) for k, v in c['patterns']['css'].items()},
            'js_patterns': {k: len(v) for k, v in c['patterns']['js'].items()},
        } for c in fetched],
        'total_css_added': len(combined_css),
        'timestamp': time.strftime('%Y-%m-%d %H:%M:%S'),
    }
    report_path.write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(f"ðŸ“Š Report saved to {report_path}")
    
    print("\n" + "=" * 60)
    print("  âœ… DONE! Restart the server to see changes.")
    print("  Run: taskkill /F /IM node.exe; cd backend; node src/server.js")
    print("=" * 60)


if __name__ == '__main__':
    main()
