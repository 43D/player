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

    step(delta: 1 | -1, loop: boolean) {
        if (!this.current) return false;
        const index = this.items.indexOf(this.current) + delta;
        if (!loop && !this.items[index]) return false;
        this.current = this.items[(index + this.items.length) % this.items.length];
        return true;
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
