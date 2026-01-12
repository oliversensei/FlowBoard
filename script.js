const STORAGE_KEY = "flowboard_pro_2026";

function loadData() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : getDefaultData();
    } catch (e) {
        console.error("Failed to load data from localStorage:", e);
        return getDefaultData();
    }
}

function getDefaultData() {
    return {
        columns: {
            todo:     { title: "To Do",     cards: [] },
            progress: { title: "In Progress", cards: [] },
            review:   { title: "Review",    cards: [] },
            done:     { title: "Done",      cards: [] }
        }
    };
}

function saveData(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
        console.error("Failed to save data to localStorage:", e);
    }
}

function createCard(cardData) {
    const card = document.createElement("div");
    card.className = `card status-${cardData.status || "todo"}`;
    card.draggable = true;
    card.dataset.id = cardData.id;

    card.innerHTML = `
        <select class="status-select">
            <option value="todo"     ${cardData.status === "todo" ? "selected" : ""}>To Do</option>
            <option value="progress" ${cardData.status === "progress" ? "selected" : ""}>In Progress</option>
            <option value="review"   ${cardData.status === "review" ? "selected" : ""}>Review</option>
            <option value="done"     ${cardData.status === "done" ? "selected" : ""}>Done</option>
        </select>
        <div class="card-title" contenteditable="false">${cardData.title || "New Task"}</div>
        <div class="card-desc" contenteditable="false">${cardData.description || ""}</div>
    `;

    const titleEl = card.querySelector(".card-title");
    const descEl  = card.querySelector(".card-desc");
    const statusSelect = card.querySelector(".status-select");

    titleEl.addEventListener("dblclick", () => {
        titleEl.contentEditable = true;
        titleEl.focus();
    });

    descEl.addEventListener("dblclick", () => {
        descEl.contentEditable = true;
        descEl.focus();
    });

    titleEl.addEventListener("blur", () => {
        titleEl.contentEditable = false;
        const newTitle = titleEl.textContent.trim();
        if (newTitle) updateCard(cardData.id, { title: newTitle });
    });

    descEl.addEventListener("blur", () => {
        descEl.contentEditable = false;
        updateCard(cardData.id, { description: descEl.textContent.trim() });
    });

    statusSelect.addEventListener("change", (e) => {
        changeStatus(cardData.id, e.target.value);
    });

    card.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", cardData.id);
        setTimeout(() => card.style.opacity = "0.45", 0);
    });

    card.addEventListener("dragend", () => {
        card.style.opacity = "1";
        document.querySelectorAll(".column").forEach(col => col.classList.remove("dragover"));
    });

    return card;
}

function renderBoard() {
    const board = document.getElementById("board");
    if (!board) return;

    board.innerHTML = "";

    const data = loadData();

    Object.entries(data.columns).forEach(([columnId, column]) => {
        const colElement = document.createElement("div");
        colElement.className = "column";
        colElement.id = columnId;

        const header = document.createElement("div");
        header.className = "column-header";
        header.textContent = column.title || "Untitled";

        header.addEventListener("dblclick", () => {
            header.contentEditable = true;
            header.focus();
        });

        header.addEventListener("blur", () => {
            header.contentEditable = false;
            const newTitle = header.textContent.trim();
            if (newTitle && newTitle !== column.title) {
                column.title = newTitle;
                saveData(data);
                renderBoard();
            }
        });

        colElement.appendChild(header);

        column.cards.forEach(cardData => {
            colElement.appendChild(createCard(cardData));
        });

        const addButton = document.createElement("div");
        addButton.className = "add-btn";
        addButton.textContent = "+ Add Task";
        addButton.addEventListener("click", () => addNewCard(columnId));
        colElement.appendChild(addButton);

        colElement.addEventListener("dragover", (e) => {
            e.preventDefault();
            colElement.classList.add("dragover");
        });

        colElement.addEventListener("dragleave", () => {
            colElement.classList.remove("dragover");
        });

        colElement.addEventListener("drop", (e) => {
            e.preventDefault();
            const cardId = e.dataTransfer.getData("text/plain");
            if (cardId) {
                moveCard(cardId, columnId);
            }
            colElement.classList.remove("dragover");
        });

        board.appendChild(colElement);
    });
}

function addNewCard(columnId) {
    const data = loadData();
    const newCard = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        title: "New Task",
        description: "",
        status: columnId
    };

    data.columns[columnId].cards.push(newCard);
    saveData(data);
    renderBoard();
}

function updateCard(cardId, updates) {
    const data = loadData();

    for (const column of Object.values(data.columns)) {
        const card = column.cards.find(c => c.id === cardId);
        if (card) {
            Object.assign(card, updates);
            saveData(data);
            renderBoard();
            return;
        }
    }
}

function changeStatus(cardId, newStatus) {
    const data = loadData();
    let foundCard = null;
    let sourceColumnId = null;

    for (const [colId, column] of Object.entries(data.columns)) {
        const index = column.cards.findIndex(c => c.id === cardId);
        if (index !== -1) {
            foundCard = column.cards.splice(index, 1)[0];
            sourceColumnId = colId;
            break;
        }
    }

    if (foundCard) {
        foundCard.status = newStatus;
        data.columns[newStatus].cards.push(foundCard);
        saveData(data);
        renderBoard();
    }
}

function moveCard(cardId, targetColumnId) {
    changeStatus(cardId, targetColumnId);
}

document.addEventListener("DOMContentLoaded", () => {
    renderBoard();
});