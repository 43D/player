import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

type Props = {
    count: number;
    height: number;
    pinned?: number;
    children: (start: number, end: number) => ReactNode;
};

// Keep measured heights when rows leave the viewport. A focused row stays mounted.
function Block({ count, height, pinned, children, start }: Props & { start: number }) {
    const ref = useRef<HTMLDivElement>(null);
    const [measured, setMeasured] = useState(count * height);
    const [visible, setVisible] = useState(start === 0 || !("IntersectionObserver" in window));
    const [focused, setFocused] = useState(false);
    const rendered = visible || focused || (pinned !== undefined && pinned >= start && pinned < start + count);
    useLayoutEffect(() => {
        if (!("IntersectionObserver" in window)) return;
        const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "900px" });
        observer.observe(ref.current!);
        return () => observer.disconnect();
    }, []);

    useLayoutEffect(() => {
        if (!rendered || !("ResizeObserver" in window)) return;
        const observer = new ResizeObserver(([entry]) => {
            if (entry.contentRect.height) setMeasured(entry.contentRect.height);
        });
        observer.observe(ref.current!);
        return () => observer.disconnect();
    }, [rendered]);

    return <div ref={ref} style={{ height: rendered ? undefined : measured }}
        onFocus={() => setFocused(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}>
        {rendered && children(start, start + count)}
    </div>;
}

export default function Windowed(props: Props) {
    if (props.count <= 100) return props.children(0, props.count);
    const size = 40;
    return <div data-windowed>
        {Array.from({ length: Math.ceil(props.count / size) }, (_, i) =>
            <Block {...props} key={i} start={i * size} count={Math.min(size, props.count - i * size)} />)}
    </div>;
}
