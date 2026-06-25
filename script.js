/**
 * Quantum Calc - Core Application Script
 * Features: Arithmetic, Scientific functions, Keyboard Support, History Log, Theme toggle, Keypress animations
 */

class Calculator {
    constructor(expressionElement, displayElement, historyListElement) {
        this.expressionElement = expressionElement;
        this.displayElement = displayElement;
        this.historyListElement = historyListElement;
        this.clear();
        this.loadHistory();
    }

    clear() {
        this.currentOperand = '0';
        this.previousOperand = '';
        this.operation = undefined;
        this.expressionString = '';
        this.shouldResetScreen = false;
        this.updateDisplay();
    }

    delete() {
        if (this.shouldResetScreen) {
            this.clear();
            return;
        }
        if (this.currentOperand === '0' || this.currentOperand === '') return;
        if (this.currentOperand.length === 1) {
            this.currentOperand = '0';
        } else {
            this.currentOperand = this.currentOperand.slice(0, -1);
        }
        this.updateDisplay();
    }

    appendNumber(number) {
        // Reset after calculation evaluate
        if (this.shouldResetScreen) {
            this.currentOperand = '';
            this.shouldResetScreen = false;
        }

        // Limit length
        if (this.currentOperand.length > 15) return;

        // Decimal checks
        if (number === '.' && this.currentOperand.includes('.')) return;
        if (number === '.' && (this.currentOperand === '' || this.currentOperand === '0')) {
            this.currentOperand = '0.';
            this.updateDisplay();
            return;
        }

        // Leading zeros check
        if (this.currentOperand === '0' && number !== '.') {
            this.currentOperand = number.toString();
        } else {
            this.currentOperand = this.currentOperand.toString() + number.toString();
        }
        this.updateDisplay();
    }

    chooseOperation(operation) {
        if (this.currentOperand === '') return;
        
        // Handle consecutive calculation
        if (this.previousOperand !== '') {
            this.compute();
        }

        this.operation = operation;
        this.previousOperand = this.currentOperand;
        this.currentOperand = '';
        this.shouldResetScreen = false;
        this.updateDisplay();
    }

    // Immediate Scientific Operators (Unary)
    applyUnaryOperation(type) {
        let val = parseFloat(this.currentOperand);
        if (isNaN(val)) return;

        let result;
        let desc = '';

        switch (type) {
            case 'sqrt':
                if (val < 0) {
                    this.currentOperand = 'Error';
                    this.updateDisplay();
                    return;
                }
                result = Math.sqrt(val);
                desc = `√(${val})`;
                break;
            case 'square':
                result = val * val;
                desc = `(${val})²`;
                break;
            case 'percent':
                result = val / 100;
                desc = `${val}%`;
                break;
            case 'toggle-sign':
                result = val * -1;
                this.currentOperand = result.toString();
                this.updateDisplay();
                return; // Doesn't need to add history on toggle sign alone
            default:
                return;
        }

        // Save action in display
        this.expressionString = desc;
        this.currentOperand = this.formatOutput(result);
        this.shouldResetScreen = true;
        
        // Add to history log
        this.addHistory(desc, this.currentOperand);
        this.updateDisplay();
    }

    compute() {
        let computation;
        const prev = parseFloat(this.previousOperand);
        const current = parseFloat(this.currentOperand);
        
        if (isNaN(prev) || isNaN(current)) return;

        switch (this.operation) {
            case 'add':
            case '+':
                computation = prev + current;
                break;
            case 'subtract':
            case '-':
                computation = prev - current;
                break;
            case 'multiply':
            case '*':
                computation = prev * current;
                break;
            case 'divide':
            case '/':
                if (current === 0) {
                    this.currentOperand = 'Error';
                    this.expressionString = `${prev} ÷ 0`;
                    this.previousOperand = '';
                    this.operation = undefined;
                    this.shouldResetScreen = true;
                    this.updateDisplay();
                    return;
                }
                computation = prev / current;
                break;
            default:
                return;
        }

        const opSymbol = this.getOperationSymbol(this.operation);
        const fullExpr = `${this.formatDisplayValue(prev)} ${opSymbol} ${this.formatDisplayValue(current)}`;
        
        this.currentOperand = this.formatOutput(computation);
        this.expressionString = fullExpr + ' =';
        
        // Add to history log
        this.addHistory(this.expressionString, this.currentOperand);
        
        this.operation = undefined;
        this.previousOperand = '';
        this.shouldResetScreen = true;
        this.updateDisplay();
    }

    getOperationSymbol(op) {
        switch (op) {
            case 'add':
            case '+': return '+';
            case 'subtract':
            case '-': return '−';
            case 'multiply':
            case '*': return '×';
            case 'divide':
            case '/': return '÷';
            default: return '';
        }
    }

    formatOutput(number) {
        if (typeof number !== 'number') return number.toString();
        // Check for scientific notation or high precision float
        if (number.toString().length > 15) {
            return Number(number.toPrecision(12)).toString();
        }
        return number.toString();
    }

    formatDisplayValue(value) {
        if (value === 'Error') return 'Error';
        const stringValue = value.toString();
        const integerDigits = parseFloat(stringValue.split('.')[0]);
        const decimalDigits = stringValue.split('.')[1];
        let integerDisplay;
        
        if (isNaN(integerDigits)) {
            integerDisplay = '';
        } else {
            integerDisplay = integerDigits.toLocaleString('en', { maximumFractionDigits: 0 });
        }

        if (decimalDigits != null) {
            return `${integerDisplay}.${decimalDigits}`;
        } else {
            return integerDisplay;
        }
    }

    updateDisplay() {
        // Display Main Number
        if (this.currentOperand === 'Error') {
            this.displayElement.textContent = 'Error';
        } else {
            this.displayElement.textContent = this.formatDisplayValue(this.currentOperand || '0');
        }

        // Display Top Expression String
        if (this.operation != null) {
            const opSymbol = this.getOperationSymbol(this.operation);
            this.expressionElement.textContent = `${this.formatDisplayValue(this.previousOperand)} ${opSymbol}`;
        } else {
            this.expressionElement.textContent = this.expressionString;
        }
    }

    // ==========================================================================
    // History Persistence & UI Rendering
    // ==========================================================================
    addHistory(expr, result) {
        let history = JSON.parse(localStorage.getItem('calc-history')) || [];
        history.unshift({ expr, result });
        
        // Cap at 20 logs
        if (history.length > 20) history.pop();
        
        localStorage.setItem('calc-history', JSON.stringify(history));
        this.renderHistoryList(history);
    }

    loadHistory() {
        const history = JSON.parse(localStorage.getItem('calc-history')) || [];
        this.renderHistoryList(history);
    }

    clearHistoryList() {
        localStorage.removeItem('calc-history');
        this.renderHistoryList([]);
    }

    renderHistoryList(history) {
        this.historyListElement.innerHTML = '';
        
        if (history.length === 0) {
            this.historyListElement.innerHTML = `
                <div class="empty-history">
                    <i class="fa-regular fa-clock"></i>
                    <p>No history yet</p>
                </div>
            `;
            return;
        }

        history.forEach(item => {
            const historyItem = document.createElement('div');
            historyItem.className = 'history-item';
            historyItem.innerHTML = `
                <span class="history-item-expr">${item.expr}</span>
                <span class="history-item-result">${item.result}</span>
            `;

            // Recall value when history clicked
            historyItem.addEventListener('click', () => {
                this.currentOperand = item.result.replace(/,/g, ''); // strip commas
                this.expressionString = item.expr;
                this.shouldResetScreen = true;
                this.updateDisplay();
            });

            this.historyListElement.appendChild(historyItem);
        });
    }
}

// ==========================================================================
// Initialization & Global Event Listeners
// ==========================================================================
const expressionDisplay = document.getElementById('expression');
const resultDisplay = document.getElementById('display');
const historyList = document.getElementById('history-list');
const toggleHistoryBtn = document.getElementById('toggle-history');
const historyDrawer = document.getElementById('history-drawer');
const clearHistoryBtn = document.getElementById('clear-history');
const themeBtn = document.getElementById('calc-theme');

// Init Calculator
const calculator = new Calculator(expressionDisplay, resultDisplay, historyList);

// Toggle History Drawer
toggleHistoryBtn.addEventListener('click', () => {
    historyDrawer.classList.toggle('collapsed');
});

// Clear History
clearHistoryBtn.addEventListener('click', () => {
    calculator.clearHistoryList();
});

// Theme Switching
themeBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('calc-theme', newTheme);
});

// Load Theme preference
const savedCalcTheme = localStorage.getItem('calc-theme');
if (savedCalcTheme) {
    document.documentElement.setAttribute('data-theme', savedCalcTheme);
} else {
    document.documentElement.setAttribute('data-theme', 'dark');
}

// Listen to Keypad Clicks
document.querySelector('.keypad').addEventListener('click', (e) => {
    const button = e.target.closest('.btn');
    if (!button) return;

    // Pulse key effect
    button.classList.add('pressed');
    setTimeout(() => button.classList.remove('pressed'), 150);

    const val = button.textContent;
    const op = button.getAttribute('data-op');
    const num = button.innerText;

    if (button.classList.contains('btn-num')) {
        calculator.appendNumber(val);
    } else if (button.classList.contains('btn-op')) {
        calculator.chooseOperation(op);
    } else if (button.classList.contains('btn-sci')) {
        if (op) {
            calculator.applyUnaryOperation(op);
        }
    } else if (button.id === 'clear') {
        calculator.clear();
    } else if (button.id === 'backspace' || button.closest('#backspace')) {
        calculator.delete();
    } else if (button.id === 'equals') {
        calculator.compute();
    }
});

// Keyboard Input Event Mapping
document.addEventListener('keydown', (e) => {
    // Prevent default actions for standard calculator shortcuts (e.g. forward slash page search in Firefox)
    if (['/', '*', '-', '+', 'Enter', 'Backspace', 'Escape'].includes(e.key)) {
        e.preventDefault();
    }

    let keyStr = e.key;
    if (keyStr === 'Enter' || keyStr === '=') keyStr = 'Enter';
    
    // Find button in keypad with matching data-key
    const btn = document.querySelector(`.btn[data-key="${keyStr}"]`);
    if (btn) {
        btn.click();
    }
});
