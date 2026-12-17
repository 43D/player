class UniqueNumberList {
    private items: number[] = [];
    private currentIndex: number = -1;

    private signalNextChange() {
        const event = new CustomEvent("nextChangeQueue", { detail: this.current });
        window.dispatchEvent(event);
    };

    get index(): number {
        return this.currentIndex;
    };

    get current(): number | undefined {
        return this.items[this.currentIndex];
    };

    restore(items: number[], currentIndex: number, autoplay: boolean = true): void {
        this.items = items;
        this.currentIndex = currentIndex;
        if (autoplay) this.signalNextChange();
    };

    addToEnd(num: number): void {
        if (!this.items.includes(num)) {
            this.items.push(num);
            if (this.currentIndex === -1 || this.items.length === 1) {
                this.currentIndex = 0;
                this.signalNextChange();
            }
        }
    };

    addAfterCurrent(num: number): void {
        if (!this.items.includes(num)) {
            this.items.splice(this.currentIndex + 1, 0, num);
            if (this.currentIndex === -1 || this.items.length === 1) {
                this.currentIndex = 0;
                this.signalNextChange();
            }
        }
    };

    remove(num: number): void {
        const idx = this.items.indexOf(num);
        if (idx !== -1) {
            this.items.splice(idx, 1);
            if (this.items.length === 0) {
                this.currentIndex = -1;
                this.signalNextChange();
            } else if (idx < this.currentIndex) {
                this.currentIndex--;
            } else if (idx === this.currentIndex) {
                if (this.currentIndex >= this.items.length)
                    this.currentIndex = this.items.length - 1;
                this.signalNextChange();
            }
        }
    };

    next(loop: boolean = false): void {
        if (this.currentIndex < this.items.length - 1) {
            this.currentIndex++;
            this.signalNextChange();
        } else if (loop) {
            this.currentIndex = 0;
            this.signalNextChange();
        }
    };

    prev(loop: boolean = false): void {
        if (this.currentIndex > 0) {
            this.currentIndex--;
            this.signalNextChange();
        } else if (loop) {
            this.currentIndex = this.items.length - 1;
            this.signalNextChange();
        }
    };

    shuffle(): void {
        const currentItem = this.current;
        for (let i = this.items.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.items[i], this.items[j]] = [this.items[j], this.items[i]];
        }
        if (currentItem !== undefined && this.currentIndex > 1) {
            this.currentIndex = this.items.indexOf(currentItem);
            this.signalNextChange();
        }
    };

    clear(): void {
        this.items = [];
        this.currentIndex = -1;
        this.signalNextChange();
    };

    getList(): number[] {
        return [...this.items];
    };
};

export default UniqueNumberList;

// // Exemplo de uso
// const list = new UniqueNumberList();
// list.addToEnd(10);
// list.addToEnd(20);
// list.addToEnd(30);

// list.addAfterCurrent(15); // adiciona depois do atual (10)

// console.log(list.getList()); // [10, 15, 20, 30]
// console.log(list.current);   // 10

// list.next();
// console.log(list.current);   // 15

// list.remove(15);
// console.log(list.getList()); // [10, 20, 30]
// console.log(list.current);   // 20 (índice ajustado sozinho)
