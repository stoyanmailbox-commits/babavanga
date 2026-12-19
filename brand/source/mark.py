import os,sys
sys.path.insert(0,'/tmp/bvtools')
import cairosvg
INK='#14263C'; MIST='#A9C3D4'; CORAL='#F04E30'; PAPER='#F6F1E7'; CREAM='#FFF7E8'

def mark(x=0,y=0,s=1,ink=INK,mist=MIST,coral=CORAL,fill=PAPER):
    """One line: chart -> scarf arch -> knot -> chart -> forecast dots. 1200x760 box."""
    return f'''<g transform="translate({x},{y}) scale({s})" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- shoulder sweep -->
    <path d="M330 612 C470 548 640 528 782 540" stroke="{ink}" stroke-width="26"/>
    <!-- main line: chart, up over scarf arch, down to knot, out as chart -->
    <path d="M70 600 L210 512 L322 556 C400 440 450 240 580 150 C620 122 660 110 700 108" stroke="{ink}" stroke-width="30"/>
    <path d="M700 108 C810 104 890 180 902 300 C906 340 898 382 880 420" stroke="{mist}" stroke-width="30"/>
    <path d="M880 420 C856 478 824 518 782 540 C856 586 930 586 1002 512" stroke="{ink}" stroke-width="30"/>
    <!-- inner fold -->
    <path d="M596 300 C640 420 712 500 782 540" stroke="{ink}" stroke-width="26"/>
    <!-- knot loops -->
    <path d="M782 540 C736 586 724 646 744 700 C792 672 806 606 782 540 Z" stroke="{ink}" stroke-width="24" fill="{fill}"/>
    <path d="M782 540 C828 582 846 640 830 694 C784 668 766 604 782 540 Z" stroke="{ink}" stroke-width="24" fill="{fill}"/>
    <circle cx="782" cy="540" r="30" fill="{ink}" stroke="none"/>
    <!-- chart data points -->
    <circle cx="210" cy="512" r="30" fill="{ink}" stroke="none"/>
    <circle cx="322" cy="556" r="30" fill="{ink}" stroke="none"/>
    <!-- forecast dots -->
    <circle cx="1052" cy="462" r="17" fill="{coral}" stroke="none"/>
    <circle cx="1096" cy="420" r="23" fill="{coral}" stroke="none"/>
    <circle cx="1146" cy="372" r="29" fill="{coral}" stroke="none"/>
    </g>'''

if __name__=='__main__':
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760"><rect width="1200" height="760" fill="{fill}"/>{mark()}</svg>'
    os.makedirs(os.path.expanduser('~/workspace/babavanga-final'),exist_ok=True)
    open(os.path.expanduser('~/workspace/babavanga-final/mark-test.svg'),'w').write(svg)
    cairosvg.svg2png(bytestring=svg.encode(),write_to=os.path.expanduser('~/workspace/babavanga-final/mark-test.png'),output_width=1200,output_height=760)
    print('ok')
