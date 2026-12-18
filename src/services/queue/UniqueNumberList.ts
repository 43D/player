export function reorder(items: readonly number[], id: number, target: number) {
    const from = items.indexOf(id);
    const to = items.indexOf(target);
    if (from < 0 || to < 0 || from === to) return items.slice();
    const result = items.toSpliced(from, 1);
    result.splice(to, 0, id);
    return result;
}

export default class UniqueNumberList {
    private items: number[] = [];
    current: number | undefined;

    get list(): readonly number[] { return this.items; }

    restore(items: readonly number[], preferred?: number | null) {
        this.items = [...new Set(items.filter(id => Number.isSafeInteger(id) && id > 0))];
        this.current = preferred && this.items.includes(preferred) ? preferred : this.items[0];
    }

    add(id: number, next = false) {
        if (!Number.isSafeInteger(id) || id <= 0) return;
        if (this.current === id || (!next && this.items.includes(id))) return;
        this.items = this.items.filter(item => item !== id);
        const index = next && this.current ? this.items.indexOf(this.current) + 1 : this.items.length;
        this.items.splice(index, 0, id);
        this.current ??= id;
    }

    remove(id: number) {
        const index = this.items.indexOf(id);
        if (index < 0) return;
        this.items = this.items.toSpliced(index, 1);
        if (id === this.current) this.current = this.items[index] ?? this.items.at(-1);
    }

    removeMany(ids: readonly number[]) {
        const remove = new Set(ids);
        const at = this.current ? this.items.indexOf(this.current) : 0;
        const remaining = this.items.filter(id => !remove.has(id));
        if (this.current && remove.has(this.current)) {
            this.current = this.items.slice(at).find(id => !remove.has(id)) ?? remaining.at(-1);
        }
        this.items = remaining;
    }

    step(delta: 1 | -1, loop: boolean) {
        if (!this.current) return false;
        const index = this.items.indexOf(this.current) + delta;
        if (!loop && !this.items[index]) return false;
        this.current = this.items[(index + this.items.length) % this.items.length];
        return true;
    }

    move(id: number, target: number) {
        this.items = reorder(this.items, id, target);
    }

    shuffle() {
        const items = this.items.slice();
        for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [items[i], items[j]] = [items[j], items[i]];
        }
        this.items = items;
    }
}
