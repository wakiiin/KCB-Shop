// ============================================================
// KCB Shop - script.js
// One JavaScript file for every page of the site.
// Each section checks that its page exists first (for example
// "if (cartList !== null)") so the same file can be used on all pages.
// Only the topics from our lessons are used: variables, functions,
// loops, arrays, objects, events, the DOM and Regular Expressions.
// ============================================================

// SECTION 1: SMALL HELPER FUNCTIONS (used by many pages)

// formatPeso: turns a number like 408.5 into "₱408.50".
// It works in centavos so we do not need toFixed() or Math.round().
function formatPeso(amount) {
    let cents = amount * 100 + 0.5;
    cents = cents - (cents % 1);
    const pesos = (cents - (cents % 100)) / 100;
    let rest = cents % 100;
    if (rest < 10) {
        rest = "0" + rest;
    }
    return "₱" + pesos + "." + rest;
}

// getProductById: finds one product in the products list using its id.
function getProductById(id) {
    for (let product of products) {
        if (product.id === id) {
            return product;
        }
    }
    return null;
}

// getCategoryName: gives the category name (for example "Drinkware") from a category id.
function getCategoryName(categoryId) {
    for (let category of categories) {
        if (category.id === categoryId) {
            return category.name;
        }
    }
    return "";
}

// getVariantPrice: gives the price of the chosen size/option of a product.
function getVariantPrice(product, variantLabel) {
    for (let variant of product.variants) {
        if (variant.label === variantLabel) {
            return variant.price;
        }
    }
    return product.price;
}

// getUnitPrice: the price of one piece after the bulk rule.
// 50 pcs or more = the product's own bulk price, or 5% off if it has none.
function getUnitPrice(product, regularPrice, qty) {
    if (qty >= 50) {
        if (product.bulk) {
            return product.bulk;
        }
        return regularPrice * 95 / 100;
    }
    return regularPrice;
}

// showFieldState / clearFieldState: add or remove the Bootstrap green (is-valid)
// and red (is-invalid) look on a form field.
function showFieldState(input, valid) {
    input.classList.toggle("is-valid", valid);
    input.classList.toggle("is-invalid", !valid);
}

function clearFieldState(input) {
    input.classList.toggle("is-valid", false);
    input.classList.toggle("is-invalid", false);
}

// isValidAmount: true only when the typed amount is a whole number from 1 to 500.
function isValidAmount(typed) {
    const number = Number(typed);
    return typed !== "" && Number.isInteger(number) && number >= 1 && number <= 500;
}

// limitAmount: if the typed amount is a whole number bigger than 500, it is changed to 500 (the most one item can have).
// Used on the product page and in the cart. Lesson: functions, if statements, DOM (.value)
function limitAmount(box) {
    const number = Number(box.value);
    if (box.value !== "" && Number.isInteger(number) && number > 500) {
        box.value = 500;
    }
}

// goToPage: opens another page of the website.
function goToPage(address) {
    window.location.href = address;
}

// todayText: gives today's date as words, for example "November 30, 2026". Used for the receipt, My Orders and the order steps.
// Beyond the lessons: the built-in Date object and toLocaleDateString() (not taught in class).
function todayText() {
    const now = new Date();
    return now.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

// scrollToTop: moves the page back to the top.
function scrollToTop() {

    window.scrollTo(0, 0);
}

// Mobile menu: the ☰ button opens and closes the navigation links.
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

if (menuToggle !== null) {
    menuToggle.onclick = function () {
        if (mainNav.className === "main-nav") {
            mainNav.className = "main-nav open";
            menuToggle.setAttribute("aria-expanded", "true");
        } else {
            mainNav.className = "main-nav";
            menuToggle.setAttribute("aria-expanded", "false");
        }
    };
}

// POPUP: one reusable message box (title, message and buttons).
const popup = document.getElementById("popup");

// showPopup: fills the popup with a title, a message and buttons, then shows it.
// CHANGED: a 4th value, messageHasBold, was added. When it is true the message is written with innerHTML so <strong> (bold) works.
// Only our own text is used with it (numbers and product names from the catalog), never text the customer typed.
// Lesson: DOM (textContent vs innerHTML)
function showPopup(title, message, buttonsHTML, messageHasBold) {
    document.getElementById("popupTitle").textContent = title;
    if (messageHasBold === true) {
        document.getElementById("popupText").innerHTML = message;
    } else {
        document.getElementById("popupText").textContent = message;
    }
    document.getElementById("popupButtons").innerHTML = buttonsHTML;
    popup.style.display = "flex";

    const closeButtons = document.getElementsByClassName("popup-close");
    for (let button of closeButtons) {
        button.addEventListener("click", function () {
            popup.style.display = "none";
        });
    }
}

// SECTION 2: PRODUCTS PAGE (the product view, gallery and Add to Cart)

// These variables remember what the customer picked on the product page.
const productDetail = document.getElementById("productDetail");

let currentProduct = null;
let chosenVariant = "";
let chosenColor = "";
let chosenGroup = "";
let amount = 1;

// updateDetailPrice: shows the price for the chosen option and amount
// (and the bulk price when the amount is 50 or more).
function updateDetailPrice() {
    const regular = getVariantPrice(currentProduct, chosenVariant);
    const unit = getUnitPrice(currentProduct, regular, amount);
    const priceBox = document.getElementById("detailPrice");

    if (unit < regular) {
        priceBox.textContent = formatPeso(unit) + " each (bulk price for 50+ pcs)";
    } else {
        priceBox.textContent = formatPeso(regular);
    }
}

// getVariantImg: the photo used in the cart for the chosen option.
function getVariantImg(product, variantLabel) {
    for (let variant of product.variants) {
        if (variant.label === variantLabel && variant.photos !== undefined) {
            return product.photos[variant.photos[0]];
        }
    }
    return product.img;
}

// listHas / firstIndexOf: tiny list helpers written with a for loop.
function listHas(list, value) {
    for (let item of list) {
        if (item === value) {
            return true;
        }
    }
    return false;
}

// ADDED: one email check used by ALL forms (Contact, Log in, Register and Checkout), so they all behave the same.
// emailProblem returns "" when the email is fine, or the message to show when it is not.
// Rules: exactly one @, no spaces, a name part made of letters/numbers with single . _ + - between them,
// a domain such as gmail.com whose last part is letters only, and a typo like .con / .cmo is blocked.
// Lesson: functions, strings (split), loops, regular expressions
const emailBadEndings = ["con", "cmo", "vom", "xom", "coom", "cim"];

function emailProblem(email) {
    const generalMessage = "Please enter a valid email address (example: name@gmail.com).";
    const parts = email.split("@");
    if (parts.length !== 2) {
        return generalMessage;
    }
    const namePart = parts[0];
    const domainPart = parts[1];
    if (!/^[A-Za-z0-9]+([._+-][A-Za-z0-9]+)*$/.test(namePart)) {
        return generalMessage;
    }
    const labels = domainPart.split(".");
    if (labels.length < 2) {
        return generalMessage;
    }
    for (let label of labels) {
        if (!/^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(label)) {
            return generalMessage;
        }
    }
    const ending = labels[labels.length - 1].toLowerCase();
    if (!/^[A-Za-z]{2,}$/.test(ending)) {
        return generalMessage;
    }
    if (listHas(emailBadEndings, ending)) {
        return "Did you mean .com? Please check your email.";
    }
    return "";
}

function firstIndexOf(list, value) {
    for (let i = 0; i < list.length; i++) {
        if (list[i] === value) {
            return i;
        }
    }
    return -1;
}

// PHOTO GALLERY: currentPhotos holds the photos of the open product,
// photoIndex is the photo being shown.
let currentPhotos = [];
let photoIndex = 0;

// photoOwner: which size/option a photo belongs to (or "" if none).
function photoOwner(index) {
    for (let variant of currentProduct.variants) {
        if (variant.label === chosenVariant && variant.photos !== undefined && listHas(variant.photos, index)) {
            return variant.label;
        }
    }
    for (let variant of currentProduct.variants) {
        if (variant.photos !== undefined && listHas(variant.photos, index)) {
            return variant.label;
        }
    }
    return "";
}

// highlightOption: marks an option button as chosen and updates price and inputs.
// Used when the customer browses photos with the arrows.
function highlightOption(label) {
    for (let variant of currentProduct.variants) {
        if (variant.label === label && variant.group !== undefined && variant.group !== chosenGroup) {
            chosenGroup = variant.group;
            highlightGroupButton();
            buildSizeRow();
            buildColorRow();
        }
    }
    const buttons = document.getElementById("sizeOptions").children;
    for (let button of buttons) {
        if (button.getAttribute("data-value") === label) {
            button.className = "option-btn active";
        } else {
            button.className = "option-btn";
        }
    }
    chosenVariant = label;
    updateDetailPrice();
    buildDesignSlots();
}

// showPhoto: shows one photo, updates the counter and thumbnails,
// and highlights the option that photo belongs to.
function showPhoto(index) {
    photoIndex = index;
    const photoBox = document.getElementById("detailImg");
    photoBox.setAttribute("src", currentPhotos[index]);
    photoBox.setAttribute("alt", altFor(currentPhotos[index], currentProduct.name));
    document.getElementById("photoCount").textContent = (index + 1) + " / " + currentPhotos.length;

    const thumbButtons = document.getElementById("thumbs").children;
    for (let i = 0; i < thumbButtons.length; i++) {
        if (i === index) {
            thumbButtons[i].className = "thumb-btn active";
        } else {
            thumbButtons[i].className = "thumb-btn";
        }
    }

    const owner = photoOwner(index);
    if (owner !== "" && owner !== chosenVariant) {
        highlightOption(owner);
    }
    document.getElementById("photoOption").textContent = owner === "" ? "" : "This photo: " + owner;
}

// buildGallery: creates the thumbnails and shows the first photo of the product.
function buildGallery() {
    if (currentProduct.photos !== undefined) {
        currentPhotos = currentProduct.photos;
    } else {
        currentPhotos = [currentProduct.img];
    }

    let thumbHTML = "";
    for (let i = 0; i < currentPhotos.length; i++) {
        thumbHTML = thumbHTML + `<button type="button" class="thumb-btn" data-index="${i}" aria-label="Photo ${i + 1}"><img src="${currentPhotos[i]}" alt="${altFor(currentPhotos[i], currentProduct.name)}"></button>`;
    }
    const thumbBox = document.getElementById("thumbs");
    thumbBox.innerHTML = thumbHTML;
    for (let button of thumbBox.children) {
        button.addEventListener("click", function () {
            showPhoto(Number(button.getAttribute("data-index")));
        });
    }

    const several = currentPhotos.length > 1;
    document.getElementById("photoPrev").style.display = several ? "block" : "none";
    document.getElementById("photoNext").style.display = several ? "block" : "none";
    document.getElementById("photoCount").style.display = several ? "block" : "none";
    thumbBox.style.display = several ? "flex" : "none";

    let first = 0;
    for (let variant of currentProduct.variants) {
        if (variant.label === chosenVariant && variant.photos !== undefined) {
            first = variant.photos[0];
        }
    }
    showPhoto(first);
}

// buildOptionButtons: creates a row of option buttons (sizes or colors).
// onPick runs when one is clicked; shownList is the text shown on the buttons.
function buildOptionButtons(optionsList, boxId, onPick, shownList) {
    const box = document.getElementById(boxId);
    let html = "";
    for (let i = 0; i < optionsList.length; i++) {
        let shown = optionsList[i];
        if (shownList !== undefined) {
            shown = shownList[i];
        }
        html = html + `<button type="button" class="option-btn" data-value="${optionsList[i]}">${shown}</button>`;
    }
    box.innerHTML = html;

    const buttons = box.children;
    for (let button of buttons) {
        button.addEventListener("click", function () {
            for (let b of buttons) {
                b.className = "option-btn";
            }
            button.className = "option-btn active";
            onPick(button.getAttribute("data-value"));
        });
    }
    buttons[0].className = "option-btn active";
}

// PERSONALIZATION INPUTS: each product/option "asks" for different things:
// text, photo, either, text2 (front + back text), photo2, or text+photo.
let currentAsk = "";

// chosenPrintType: returns "Engraving" or "Print" (whichever radio is checked).
function chosenPrintType() {
    let printType = "";
    const radios = document.querySelectorAll('input[name="printType"]');
    radios.forEach(function (radio) {
        if (radio.checked) {
            printType = radio.value;
        }
    });
    return printType;
}

// currentColorName: the text color name, or "" for Engraving (engraving has no color).
function currentColorName() {
    if (chosenPrintType() === "Engraving") {
        return "";
    }
    return document.getElementById("textColorName").textContent;
}

// updateColorBox: hides the color choices when Engraving is picked, shows them for Print.
function updateColorBox() {
    if (chosenPrintType() === "Engraving") {
        document.getElementById("colorBox").style.display = "none";
    } else {
        document.getElementById("colorBox").style.display = "block";
    }
}
let currentSlots = [];

// getAsk: what the chosen option asks for (an option can override the product).
function getAsk(product, variantLabel) {
    for (let variant of product.variants) {
        if (variant.label === variantLabel && variant.ask) {
            return variant.ask;
        }
    }
    return product.ask;
}

// slotLabels: the label of each input box (for example "Front text", "Back photo").
function slotLabels(ask) {
    const sideBox = document.getElementById("sideChoice");
    const textSide = sideBox === null ? "Front" : sideBox.value;
    const photoSide = textSide === "Front" ? "Back" : "Front";
    if (ask === "text") { return ["Name or text", "Photo or logo (optional)"]; }
    if (ask === "textonly") { return ["Name or text"]; }
    if (ask === "photo") { return ["Photo, logo or design"]; }
    if (ask === "either") { return ["Name or text", "Photo or logo"]; }
    if (ask === "text2") { return ["Front text", "Back text", "Photo or logo (optional)"]; }
    if (ask === "photo2") { return ["Front photo", "Back photo"]; }
    return [textSide + " text", photoSide + " photo"];
}

// slotKinds: the kind of each input box: "text", "photo" or "photoopt" (optional photo).
function slotKinds(ask) {
    if (ask === "text") { return ["text", "photoopt"]; }
    if (ask === "textonly") { return ["text"]; }
    if (ask === "photo") { return ["photo"]; }
    if (ask === "either") { return ["text", "photo"]; }
    if (ask === "text2") { return ["text", "text", "photoopt"]; }
    if (ask === "photo2") { return ["photo", "photo"]; }
    return ["text", "photo"];
}

// askTitles: the "Required: ..." sentence shown above the inputs.
const askTitles = {
    "text": "Required: type your name or text",
    "textonly": "Required: type your name or text",
    "photo": "Required: upload a photo, logo or design",
    "either": "Required: type your name or text, or upload a photo or logo (one is enough, or both)",
    "text2": "Required: 2 texts, one for the front and one for the back",
    "photo2": "Required: 2 photos, one for the front and one for the back",
    "text+photo": "Required: 1 text and 1 photo. Choose which side the text goes on"
};

// buildDesignSlots: draws the required input boxes for the chosen option.
// It only redraws when what the option asks for has changed.
function buildDesignSlots() {
    const ask = getAsk(currentProduct, chosenVariant);
    if (ask === currentAsk) {
        return;
    }
    currentAsk = ask;

    const kinds = slotKinds(ask);
    const labels = slotLabels(ask);
    currentSlots = kinds;

    let html = "";
    if (ask === "text+photo") {
        html = html + `<div class="form-group">
                <label for="sideChoice" class="form-label">The text goes on the</label>
                <select id="sideChoice" class="form-select">
                    <option value="Front">Front (photo goes on the back)</option>
                    <option value="Back">Back (photo goes on the front)</option>
                </select>
            </div>`;
    }
    for (let i = 0; i < kinds.length; i++) {
        if (kinds[i] === "text") {
            html = html + `<div class="form-group">
                    <label for="slot${i}" class="form-label" id="slotLabel${i}">${labels[i]}</label>
                    <input type="text" id="slot${i}" class="form-control" maxlength="20" placeholder="e.g. Katherine">
                    <span class="char-count" id="slotCount${i}">0 / 20</span>
                    <div class="invalid-feedback" id="slotError${i}">Please type 1 to 20 characters.</div>
                </div>`;
        } else {
            html = html + `<div class="form-group">
                    <label for="slot${i}" class="form-label" id="slotLabel${i}">${labels[i]}</label>
                    <input type="file" id="slot${i}" class="form-control" accept="image/*">
                    <div class="invalid-feedback" id="slotError${i}">Please choose a JPG or PNG photo.</div>
                </div>`;
        }
    }
    document.getElementById("designSlots").innerHTML = html;
    document.getElementById("designTitle").textContent = askTitles[ask];
    document.getElementById("needHint").textContent = "⚠ " + askTitles[ask] + " (see Personalize below)";

    let hint = "We will check your photo before we make your item.";
    if (ask === "either") {
        hint = "Text is up to 20 characters. You can fill in just one, or both.";
    } else if (ask === "textonly") {
        hint = "Text is up to 20 characters.";
    } else if (!listHas(kinds, "photo")) {
        hint = "Text is up to 20 characters. You can also add a photo or logo if you like (optional).";
    }
    document.getElementById("designHint").textContent = hint;

    const hasText = listHas(kinds, "text");
    const textTab = document.getElementById("tabTextBtn");
    textTab.style.display = hasText ? "" : "none";
    document.getElementById("tabPrintBtn").click();

    for (let i = 0; i < kinds.length; i++) {
        const box = document.getElementById("slot" + i);
        box.addEventListener("input", function () {
            clearFieldState(box);
            if (kinds[i] === "text") {
                document.getElementById("slotCount" + i).textContent = box.value.length + " / 20";
            }
        });
        box.addEventListener("change", function () {
            clearFieldState(box);
        });
    }

    const sideBox = document.getElementById("sideChoice");
    if (sideBox !== null) {
        sideBox.addEventListener("change", function () {
            const names = slotLabels(ask);
            document.getElementById("slotLabel0").textContent = names[0];
            document.getElementById("slotLabel1").textContent = names[1];
        });
    }
}

// collectDesign: reads the input boxes and checks them.
// Text must be 1 to 20 characters, photos must be JPG or PNG.
// Returns design (what is valid) and missing (what is still needed).
function collectDesign() {
    const kinds = currentSlots;
    const photoPattern = /\.(jpe?g|png)$/i;
    const design = [];
    const missing = [];
    let anyFilled = false;

    for (let i = 0; i < kinds.length; i++) {
        const box = document.getElementById("slot" + i);
        const label = document.getElementById("slotLabel" + i).textContent;
        let value = "";
        let ok = false;
        if (kinds[i] === "photoopt") {
            if (box.files.length > 0) {
                value = box.files[0].name;
                if (photoPattern.test(value)) {
                    design.push({ label: "Photo or logo", value: value, type: "photo" });
                    showFieldState(box, true);
                } else {
                    showFieldState(box, false);
                    missing.push("a JPG or PNG photo or logo");
                }
            }
            continue;
        }
        if (kinds[i] === "text") {
            value = box.value.trim();
            ok = value.length >= 1 && value.length <= 20;
        } else if (box.files.length > 0) {
            value = box.files[0].name;
            ok = photoPattern.test(value);
        }
        if (value !== "") {
            anyFilled = true;
        }
        if (ok) {
            design.push({ label: label, value: value, type: kinds[i] });
        }
        if (value !== "" && !ok && kinds[i] === "photo") {
            document.getElementById("slotError" + i).textContent = "Please choose a JPG or PNG photo.";
        }
        if (currentAsk !== "either") {
            showFieldState(box, ok);
            if (!ok) {
                missing.push(label);
            }
        } else if (value !== "" && !ok) {
            showFieldState(box, false);
            missing.push(label);
        }
    }

    if (currentAsk === "either" && design.length === 0 && missing.length === 0) {
        for (let i = 0; i < kinds.length; i++) {
            showFieldState(document.getElementById("slot" + i), false);
        }
        missing.push("a name or text, or a photo or logo");
    }
    return { design: design, missing: missing };
}

// highlightGroupButton: marks the chosen type button (used when the photo arrows move to another type).
function highlightGroupButton() {
    const buttons = document.getElementById("groupOptions").children;
    for (let button of buttons) {
        if (button.getAttribute("data-value") === chosenGroup) {
            button.className = "option-btn active";
        } else {
            button.className = "option-btn";
        }
    }
}

// buildSizeRow: builds the size/option buttons (only the ones of the chosen type, if the product has types).
function buildSizeRow() {
    document.getElementById("optionName").textContent = currentProduct.optionName === undefined ? "Option" : currentProduct.optionName;

    let sizeLabels = [];
    let sizeNames = [];
    let sizeShown = [];
    for (let variant of currentProduct.variants) {
        if (variant.group === undefined || variant.group === chosenGroup) {
            let name = variant.label;
            if (variant.short !== undefined) {
                name = variant.short;
            }
            sizeLabels.push(variant.label);
            sizeNames.push(name);
            sizeShown.push(name + "<span class=\"option-price\">" + formatPeso(variant.price) + "</span>");
        }
    }
    if (sizeLabels.length === 1) {
        sizeShown = sizeNames;
    }
    chosenVariant = sizeLabels[0];
    buildOptionButtons(sizeLabels, "sizeOptions", function (value) {
        chosenVariant = value;
        for (let variant of currentProduct.variants) {
            if (variant.label === value && variant.photos !== undefined) {
                showPhoto(variant.photos[0]);
            }
        }
        updateDetailPrice();
        buildDesignSlots();
    }, sizeShown);
}

// buildColorRow: builds the color buttons (the colors of the chosen type, or of the product).
function buildColorRow() {
    let colorList = currentProduct.colors;
    for (let variant of currentProduct.variants) {
        if (variant.label === chosenVariant && variant.colors !== undefined) {
            colorList = variant.colors;
        }
    }
    const colorRow = document.getElementById("colorRow");
    if (colorList) {
        colorRow.style.display = "block";
        chosenColor = colorList[0];
        buildOptionButtons(colorList, "colorOptions", function (value) {
            chosenColor = value;
        });
    } else {
        colorRow.style.display = "none";
        chosenColor = "";
    }
}

// showProductDetail: opens the product view for one product (name, price, options, gallery, inputs).
function showProductDetail(id) {
    currentProduct = getProductById(id);
    amount = 1;

    document.getElementById("catalogView").style.display = "none";
    productDetail.style.display = "block";
    scrollToTop();

    document.getElementById("detailCrumb").textContent = getCategoryName(currentProduct.category);
    document.getElementById("detailName").textContent = currentProduct.name;
    document.getElementById("detailDesc").textContent = currentProduct.desc;
    document.getElementById("amountValue").value = amount;

    const bulkAlert = document.getElementById("bulkAlert");
    let alertHTML = "💡 <strong>Bulk discount:</strong> get 5% off this item (each piece) when you order 50 pcs or more of it.";
    if (currentProduct.bulk) {
        alertHTML = "💡 <strong>Bulk price:</strong> " + formatPeso(currentProduct.bulk) +
                    " each when you order 50 pcs or more of this item (regular " + formatPeso(currentProduct.price) + ").";
    }
    bulkAlert.innerHTML = alertHTML;
    bulkAlert.style.display = "block";

    const groupRow = document.getElementById("groupRow");
    chosenGroup = "";
    if (currentProduct.variants[0].group !== undefined) {
        groupRow.style.display = "block";
        document.getElementById("groupName").textContent = currentProduct.groupName === undefined ? "Type" : currentProduct.groupName;
        let groupList = [];
        for (let variant of currentProduct.variants) {
            if (!listHas(groupList, variant.group)) {
                groupList.push(variant.group);
            }
        }
        chosenGroup = groupList[0];
        buildOptionButtons(groupList, "groupOptions", function (value) {
            chosenGroup = value;
            buildSizeRow();
            buildColorRow();
            for (let variant of currentProduct.variants) {
                if (variant.label === chosenVariant && variant.photos !== undefined) {
                    showPhoto(variant.photos[0]);
                }
            }
            updateDetailPrice();
            buildDesignSlots();
        });
    } else {
        groupRow.style.display = "none";
    }

    buildSizeRow();
    buildGallery();
    buildColorRow();

    const colorNote = document.getElementById("colorNote");
    if (currentProduct.method !== "both") {
        colorNote.textContent = "";
    } else {
        colorNote.textContent = "Color is only for Print. Engraving has no color choice.";
    }

    const printTypeBox = document.getElementById("printTypeOptions");

    const engraveRadio = '<div class="form-check"><input class="form-check-input" type="radio" name="printType" id="typeEngrave" value="Engraving" checked>' +
                         '<label class="form-check-label" for="typeEngrave">Engraving</label></div>';
    const printRadio = '<div class="form-check"><input class="form-check-input" type="radio" name="printType" id="typePrint" value="Print">' +
                       '<label class="form-check-label" for="typePrint">Print</label></div>';
    const printOnlyRadio = '<div class="form-check"><input class="form-check-input" type="radio" name="printType" id="typePrint" value="Print" checked>' +
                           '<label class="form-check-label" for="typePrint">Print</label></div>';

    if (currentProduct.method === "both") {
        printTypeBox.innerHTML = engraveRadio + printRadio;
    } else if (currentProduct.method === "engrave") {
        printTypeBox.innerHTML = engraveRadio +
            '<p class="hint">This item is Engraving only.</p>';
    } else {
        printTypeBox.innerHTML = printOnlyRadio +
            '<p class="hint">This item is Print only.</p>';
    }

    const typeRadios = document.querySelectorAll('input[name="printType"]');
    typeRadios.forEach(function (radio) {
        radio.addEventListener("change", updateColorBox);
    });
    updateColorBox();

    currentAsk = "";
    buildDesignSlots();
    updateDetailPrice();
}

// PRODUCT PAGE EVENTS: buttons that open the product, go back, change the amount, and move the photos.
if (productDetail !== null) {

    const viewButtons = document.getElementsByClassName("view-btn");
    for (let button of viewButtons) {
        button.addEventListener("click", function () {
            showProductDetail(Number(button.getAttribute("data-id")));
        });
    }

    function showCatalog() {
        productDetail.style.display = "none";
        document.getElementById("catalogView").style.display = "block";
        document.getElementById("detailCrumb").textContent = "";
        scrollToTop();
    }

    document.getElementById("backToProducts").addEventListener("click", function () {
        showCatalog();
    });

    document.getElementById("crumbProducts").addEventListener("click", function (event) {
        event.preventDefault();
        showCatalog();
    });

    document.getElementById("amountMinus").addEventListener("click", function () {
        if (amount > 1) {
            amount = amount - 1;
        }
        document.getElementById("amountValue").value = amount;
        updateDetailPrice();
    });
    document.getElementById("amountPlus").addEventListener("click", function () {
        if (amount < 500) {
            amount = amount + 1;
        }
        document.getElementById("amountValue").value = amount;
        updateDetailPrice();
    });

    const amountBox = document.getElementById("amountValue");
    amountBox.addEventListener("input", function () {
        limitAmount(amountBox);
        if (isValidAmount(amountBox.value)) {
            amount = Number(amountBox.value);
            updateDetailPrice();
        }
    });

    amountBox.addEventListener("change", function () {
        if (!isValidAmount(amountBox.value)) {
            amountBox.value = amount;
        }
    });

    const tabButtons = document.querySelectorAll(".tab-btn");
    tabButtons.forEach(function (tab) {
        tab.addEventListener("click", function () {
            tabButtons.forEach(function (t) {
                t.className = "tab-btn";
                document.getElementById(t.getAttribute("data-tab")).style.display = "none";
            });
            tab.className = "tab-btn active";
            document.getElementById(tab.getAttribute("data-tab")).style.display = "block";
        });
    });

    const fontSelect = document.getElementById("fontSelect");
    let fontOptions = "";
    for (let i = 0; i < fonts.length; i++) {
        fontOptions = fontOptions + `<option value="${i}" style="font-family: ${fonts[i].css}">${fonts[i].name}</option>`;
    }
    fontSelect.innerHTML = fontOptions;

    fontSelect.style.fontFamily = fonts[0].css;
    fontSelect.addEventListener("change", function () {
        fontSelect.style.fontFamily = fonts[Number(fontSelect.value)].css;
    });

    const swatches = document.querySelectorAll(".swatch");
    swatches.forEach(function (swatch) {
        swatch.addEventListener("click", function () {
            swatches.forEach(function (s) {
                s.className = "swatch";
            });
            swatch.className = "swatch active";
            document.getElementById("textColorName").textContent = swatch.getAttribute("data-name");
        });
    });
}

// designIsComplete: shows the "Please complete your personalization" popup if something is missing.
function designIsComplete() {
    // 2) check the required inputs; stop here if something is missing
    const result = collectDesign();
    if (result.missing.length > 0) {
        showPopup("Please complete your personalization",
            "We still need: " + result.missing.join(", ") + ".",
            '<button type="button" class="btn popup-close">OK</button>');
        return false;
    }
    return true;
}

// addCurrentItem: puts the item in the cart (or goes to checkout when Buy Now is used).
function addCurrentItem(goToCartNow) {
    // 1) read the font, then the print type (Engraving / Print)
    const fontIndex = Number(document.getElementById("fontSelect").value);

    let printType = "";
    const radios = document.querySelectorAll('input[name="printType"]');
    radios.forEach(function (radio) {
        if (radio.checked) {
            printType = radio.value;
        }
    });

    const result = collectDesign();
    if (result.missing.length > 0) {
        showPopup("Please complete your personalization",
            "We still need: " + result.missing.join(", ") + ".",
            '<button type="button" class="btn popup-close">OK</button>');
        return;
    }
    const design = result.design;

    let text = "";
    for (let entry of design) {
        if (entry.type === "text" && text === "") {
            text = entry.value;
        }
    }

    // 3) build the text line shown in the popup and the cart
    let line = currentProduct.name + " / " + chosenVariant;
    if (chosenColor !== "") {
        line = line + " / " + chosenColor;
    }
    line = line + " / " + printType;
    for (let entry of design) {
        if (entry.type === "text") {
            line = line + " / " + entry.label + ": \"" + entry.value + "\"";
        } else {
            line = line + " / " + entry.label + ": " + entry.value;
        }
    }
    if (text !== "") {
        line = line + " / " + fonts[fontIndex].name;
        if (currentColorName() !== "") {
            line = line + " / " + currentColorName();
        }
    }
    line = line + " × " + amount;

    // 4) add the item to the cart and save it
    cart.push({
        productId: currentProduct.id, variant: chosenVariant, color: chosenColor,
        method: printType, text: text, design: design, font: fonts[fontIndex].name,
        textColor: currentColorName(), qty: amount, note: ""
    });
    saveCart();

    // Buy Now: go straight to the Order Summary, where the items can still be edited
    if (goToCartNow) {
        try {
            sessionStorage.setItem("kcbStep", "summary");
        } catch (error) {
            return;
        }
        goToPage("cart.html");
        return;
    }

    // 5) tell the customer (the title changes when the bulk price applies)
    let title = "Added to Cart!";
    if (amount >= 50) {
        const unit = getUnitPrice(currentProduct, getVariantPrice(currentProduct, chosenVariant), amount);
        title = "You get the discounted price! " + formatPeso(unit) + " each";
    }

    let buttons = '<a class="btn" href="cart.html">View Cart</a>' +
                  '<button class="btn btn-outline popup-close">Continue Shopping</button>';
    showPopup(title, line, buttons);
}

// cartHasDiscount: true when any item in the cart has 50 pieces or more (the discounted price applies).
function cartHasDiscount() {
    for (let item of cart) {
        if (item.qty >= 50) {
            return true;
        }
    }
    return false;
}

// showDiscountPopup: tells the customer the discounted price is applied.
// CHANGED: the message now shows the real quantity the customer typed (not "50 pieces or more"),
// and the quantity and the product name are in bold. If one product is in the cart on more than one line,
// only the lines with 50 or more are added together. Lesson: arrays, loops, objects, DOM (innerHTML)
function showDiscountPopup() {
    const names = [];
    const totals = [];
    for (let item of cart) {
        if (item.qty >= 50) {
            const name = getProductById(item.productId).name;
            let found = -1;
            for (let i = 0; i < names.length; i++) {
                if (names[i] === name) {
                    found = i;
                }
            }
            if (found === -1) {
                names.push(name);
                totals.push(item.qty);
            } else {
                totals[found] = totals[found] + item.qty;
            }
        }
    }

    let partsText = "";
    for (let i = 0; i < names.length; i++) {
        const part = "<strong>" + totals[i] + " pieces</strong> of <strong>" + names[i] + "</strong>";
        if (i === 0) {
            partsText = part;
        } else if (i === names.length - 1) {
            partsText = partsText + " and " + part;
        } else {
            partsText = partsText + ", " + part;
        }
    }

    showPopup("You get the discounted price!",
        "You ordered " + partsText + ", so the discounted price is already applied to your order.",
        '<button type="button" class="btn popup-close">OK</button>', true);
}

// SECTION 3: LOG IN / REGISTER (kept in memory, there is no server yet)
const loginScreen = document.getElementById("loginScreen");
const users = [];
let currentUser = null;
let pendingBuyNow = null;

// Accounts are kept in the browser (localStorage) so a registered account is still there on the next page.
// The logged-in user is kept in sessionStorage so the customer stays logged in while moving between pages.
function saveUsers() {
    try {
        localStorage.setItem("kcbUsers", JSON.stringify(users));
    } catch (error) {
        return;
    }
}

if (loginScreen !== null) {
    for (let user of sampleUsers) {
        users.push({ name: user.name, email: user.email, password: user.password });
    }
    try {
        const savedUsers = localStorage.getItem("kcbUsers");
        if (savedUsers !== null) {
            for (let user of JSON.parse(savedUsers)) {
                let exists = false;
                for (let known of users) {
                    if (known.email === user.email) {
                        exists = true;
                    }
                }
                if (!exists) {
                    users.push(user);
                }
            }
        }
        const savedLogin = sessionStorage.getItem("kcbUser");
        if (savedLogin !== null) {
            currentUser = JSON.parse(savedLogin);
        }
    } catch (error) {
        currentUser = null;
    }
}

// updateAccountBar: shows "Hi, name!" or the Log in button.
function updateAccountBar() {
    try {
        if (currentUser === null) {
            sessionStorage.removeItem("kcbUser");
        } else {
            sessionStorage.setItem("kcbUser", JSON.stringify(currentUser));
        }
    } catch (error) {
        return;
    }
    const accountName = document.getElementById("accountName");
    const loginLink = document.getElementById("loginLink");
    if (currentUser === null) {
        accountName.textContent = "";
        loginLink.textContent = "Log in";
    } else {
        accountName.textContent = "Hi, " + currentUser.name + "!";
        loginLink.textContent = "Log out";
    }
    showOrdersLinks();
}

// showLoginTab: switches between the Log in and Register forms.
function showLoginTab(tab) {
    const isLogin = tab === "login";
    document.getElementById("loginForm").style.display = isLogin ? "block" : "none";
    document.getElementById("registerForm").style.display = isLogin ? "none" : "block";
    document.getElementById("tabLogin").classList.toggle("active", isLogin);
    document.getElementById("tabRegister").classList.toggle("active", !isLogin);
    document.getElementById("loginTitle").textContent = isLogin ? "Welcome back" : "Create account";
    document.getElementById("loginSubtitle").textContent = isLogin ? "Log in to your account" : "Sign up in under a minute";
    document.getElementById("loginMessage").textContent = "";
}

// showLoginScreen: opens the login screen with a short message.
// CHANGED: the Show password checkboxes are unchecked and the password boxes go back to hidden dots each time the screen opens.
function showLoginScreen(tab, notice) {
    showLoginTab(tab);
    hidePasswordBoxes();
    const loginNotice = document.getElementById("loginNotice");
    loginNotice.textContent = notice;
    loginNotice.style.display = notice === "" ? "none" : "block";
    loginScreen.style.display = "flex";
}

// finishLogin: after a good login/register, closes the screen and continues:
// adds the waiting item to the cart, or goes back to the catalog.
function finishLogin(user) {
    currentUser = user;
    loginScreen.style.display = "none";
    updateAccountBar();
    if (pendingBuyNow !== null) {
        const goToCartNow = pendingBuyNow;
        pendingBuyNow = null;
        addCurrentItem(goToCartNow);
    } else if (productDetail !== null) {
        productDetail.style.display = "none";
        document.getElementById("catalogView").style.display = "block";
        document.getElementById("detailCrumb").textContent = "";
        scrollToTop();
    }
}

if (loginScreen !== null) {
    updateAccountBar();
}

// ADDED: "Show password" checkboxes. A checked box changes the password box from type "password" (dots) to "text" (readable),
// and unchecking it changes it back. Lesson: DOM (getElementById, addEventListener "change", changing an element property)
function hidePasswordBoxes() {
    const pairs = [["showLoginPassword", "loginPassword"], ["showRegisterPassword", "registerPassword"]];
    for (let pair of pairs) {
        const checkbox = document.getElementById(pair[0]);
        const box = document.getElementById(pair[1]);
        if (checkbox !== null && box !== null) {
            checkbox.checked = false;
            box.type = "password";
        }
    }
}

if (loginScreen !== null) {
    const pairs = [["showLoginPassword", "loginPassword"], ["showRegisterPassword", "registerPassword"]];
    for (let pair of pairs) {
        const checkbox = document.getElementById(pair[0]);
        const box = document.getElementById(pair[1]);
        checkbox.addEventListener("change", function () {
            box.type = checkbox.checked ? "text" : "password";
        });
    }
}

if (loginScreen !== null) {
    const loginNamePattern = /^[A-Za-zÑñ .'-]+$/;

    document.getElementById("loginLink").addEventListener("click", function () {
        if (currentUser === null) {
            pendingBuyNow = null;
            showLoginScreen("login", "");
        } else {
            currentUser = null;
            updateAccountBar();
        }
    });

    document.getElementById("cartLink").addEventListener("click", function (event) {
        if (currentUser === null) {
            event.preventDefault();
            showPopup("Log in required", "Please log in or register to view your cart.",
                '<button type="button" class="btn" id="popupLogin">Log in or Register</button>' +
                '<button type="button" class="btn btn-outline popup-close">Not now</button>');
            document.getElementById("popupLogin").addEventListener("click", function () {
                popup.style.display = "none";
                pendingBuyNow = null;
                showLoginScreen("login", "Please log in or register to view your cart.");
            });
        }
    });

    document.getElementById("tabLogin").addEventListener("click", function () {
        showLoginTab("login");
    });
    document.getElementById("tabRegister").addEventListener("click", function () {
        showLoginTab("register");
    });

    document.getElementById("guestBtn").addEventListener("click", function () {
        pendingBuyNow = null;
        loginScreen.style.display = "none";
    });

    document.getElementById("forgotLink").addEventListener("click", function (event) {
        event.preventDefault();
        document.getElementById("loginMessage").textContent = "To reset your password, please email us at kcbshop.ph@gmail.com.";
    });

    document.getElementById("loginForm").addEventListener("submit", function (event) {
        event.preventDefault();
        const emailInput = document.getElementById("loginEmail");
        const passwordInput = document.getElementById("loginPassword");
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const message = document.getElementById("loginMessage");

        const emailText = emailProblem(email);
        const emailOk = emailText === "";
        const passwordOk = password.length >= 8;
        emailInput.nextElementSibling.textContent = emailOk ? "Please enter a valid email address." : emailText;
        showFieldState(emailInput, emailOk);
        showFieldState(passwordInput, passwordOk);
        if (!emailOk || !passwordOk) {
            message.textContent = "";
            return;
        }

        let found = null;
        for (let user of users) {
            if (user.email === email) {
                found = user;
            }
        }
        if (found === null) {
            let shownName = "";
            for (let letter of email) {
                if (letter === "@") {
                    break;
                }
                shownName = shownName + letter;
            }
            found = { name: shownName, email: email, password: password };
        }
        message.textContent = "";
        clearFieldState(emailInput);
        clearFieldState(passwordInput);
        passwordInput.value = "";
        finishLogin(found);
    });

    document.getElementById("registerForm").addEventListener("submit", function (event) {
        event.preventDefault();
        const nameInput = document.getElementById("registerName");
        const emailInput = document.getElementById("registerEmail");
        const passwordInput = document.getElementById("registerPassword");
        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const message = document.getElementById("loginMessage");

        const nameOk = name !== "" && loginNamePattern.test(name);
        const emailText = emailProblem(email);
        const emailOk = emailText === "";
        const passwordOk = password.length >= 8;
        emailInput.nextElementSibling.textContent = emailOk ? "Please enter a valid email address." : emailText;
        showFieldState(nameInput, nameOk);
        showFieldState(emailInput, emailOk);
        showFieldState(passwordInput, passwordOk);
        if (!nameOk || !emailOk || !passwordOk) {
            message.textContent = "";
            return;
        }

        for (let user of users) {
            if (user.email === email) {
                message.textContent = "That email is already registered. Please log in.";
                return;
            }
        }
        const newUser = { name: name, email: email, password: password };
        users.push(newUser);
        saveUsers();
        message.textContent = "";
        clearFieldState(nameInput);
        clearFieldState(emailInput);
        clearFieldState(passwordInput);
        passwordInput.value = "";
        finishLogin(newUser);
    });
}

if (productDetail !== null) {
    document.getElementById("photoPrev").addEventListener("click", function () {
        if (photoIndex === 0) {
            showPhoto(currentPhotos.length - 1);
        } else {
            showPhoto(photoIndex - 1);
        }
    });
    document.getElementById("photoNext").addEventListener("click", function () {
        if (photoIndex === currentPhotos.length - 1) {
            showPhoto(0);
        } else {
            showPhoto(photoIndex + 1);
        }
    });
    document.getElementById("addToCart").addEventListener("click", function () {
        if (!designIsComplete()) {
            return;
        }
        if (currentUser === null) {
            pendingBuyNow = false;
            showLoginScreen("login", "Please log in to add items to your cart.");
            return;
        }
        addCurrentItem(false);
    });
    document.getElementById("buyNow").addEventListener("click", function () {
        if (!designIsComplete()) {
            return;
        }
        if (currentUser === null) {
            pendingBuyNow = true;
            showLoginScreen("login", "Please log in to buy this item.");
            return;
        }
        addCurrentItem(true);
    });
}

// SECTION 4: CART PAGE
const cartList = document.getElementById("cartList");
const summaryList = document.getElementById("summaryList");
// editInSummary: false = the items are drawn in step 1 (Cart), true = in step 2 (Order Summary).
// Only one of the two lists is filled at a time, so the buttons and ids never repeat.
let editInSummary = false;
// cart: the list of items. It is saved in sessionStorage so it stays while the tab is open.
let cart = [];

try {
    const savedCart = sessionStorage.getItem("kcbCart");
    if (savedCart !== null) {
        cart = JSON.parse(savedCart);
    }
} catch (error) {
    cart = [];
}

// updateCartBadge: shows how many items are in the cart on the "View Cart" link (hidden when the cart is empty).
function updateCartBadge() {
    const badge = document.getElementById("cartBadge");
    if (badge === null) {
        return;
    }
    badge.textContent = cart.length;
    badge.style.display = cart.length > 0 ? "inline-block" : "none";
}
updateCartBadge();

// saveCart: stores the cart so a page reload does not lose it.
function saveCart() {
    try {
        sessionStorage.setItem("kcbCart", JSON.stringify(cart));
    } catch (error) {
        return;
    }
    updateCartBadge();
}

// orders: the orders placed in this visit (shown on My Orders). Saved in sessionStorage like the cart.
let orders = [];

try {
    const savedOrders = sessionStorage.getItem("kcbOrders");
    if (savedOrders !== null) {
        orders = JSON.parse(savedOrders);
    }
} catch (error) {
    orders = [];
}

// saveOrders: stores the orders so My Orders can show them.
function saveOrders() {
    try {
        sessionStorage.setItem("kcbOrders", JSON.stringify(orders));
    } catch (error) {
        return;
    }
}

// computeTotals: order total, bulk discount and grand total of the whole cart.
function computeTotals() {
    let orderTotal = 0;
    let discount = 0;
    for (let item of cart) {
        const product = getProductById(item.productId);
        const regular = getVariantPrice(product, item.variant);
        const unit = getUnitPrice(product, regular, item.qty);
        orderTotal = orderTotal + (regular * item.qty);
        discount = discount + ((regular - unit) * item.qty);
    }
    return { orderTotal: orderTotal, discount: discount, total: orderTotal - discount };
}

// Icons (SVG) for the edit and remove buttons.
const iconEdit = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                 '<path d="M11 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6"/>' +
                 '<path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>';
const iconTrash = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                  '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/>' +
                  '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

// textColors: the color names in the cart edit box.
const textColors = ["White", "Black", "Gold", "Silver", "Pink", "Blue", "Wood Brown"];

// personalText: one line describing the personalization,
// for example: Engraving / Front text: "Kath" / Back text: "Bruce" / Comic Sans.
function personalText(item) {
    let result = item.method;
    let hasText = false;
    if (item.design === undefined) {
        result = result + ' / "' + item.text + '" / ' + item.font;
        if (item.textColor !== "") {
            result = result + " / " + item.textColor;
        }
        return result;
    }
    for (let entry of item.design) {
        if (entry.type === "text") {
            result = result + " / " + entry.label + ': "' + entry.value + '"';
            hasText = true;
        } else {
            result = result + " / " + entry.label + ": " + entry.value;
        }
    }
    if (hasText) {
        result = result + " / " + item.font;
        if (item.textColor !== "") {
            result = result + " / " + item.textColor;
        }
    }
    return result;
}

// textEntryCount: how many text entries an item has (used by the edit box).
function textEntryCount(item) {
    let count = 0;
    if (item.design === undefined) {
        return 1;
    }
    for (let entry of item.design) {
        if (entry.type === "text") {
            count = count + 1;
        }
    }
    return count;
}

// fillPersonalText: writes each personalization line into the cart rows.
function fillPersonalText(listBox) {
    let i = 0;
    for (let child of listBox.children) {
        if (child.className === "cart-item") {
            child.querySelector(".cart-personal").textContent = personalText(cart[i]);
            i = i + 1;
        }
    }
}

// cartItemHTML: builds the HTML of one cart row (also used for the summary).
// withButtons = true gives the edit / remove / amount buttons.
function cartItemHTML(item, index, withButtons) {
    const product = getProductById(item.productId);
    const regular = getVariantPrice(product, item.variant);
    const unit = getUnitPrice(product, regular, item.qty);

    let priceText = formatPeso(regular);
    let bulkNote = "";
    if (unit < regular) {
        priceText = `<s>${formatPeso(regular)}</s> ${formatPeso(unit)} <span class="bulk-tag">bulk</span>`;
        bulkNote = '<p class="bulk-note">*Bulk price for this item (50 pcs or more of this item)</p>';
    }

    let options = item.variant;
    if (item.color !== "") {
        options = item.color + " / " + options;
    }

    let controls = `<div class="cart-controls"><span class="qty-text">× ${item.qty}</span></div>`;
    let editBox = "";

    if (withButtons) {

        controls = `<div class="cart-controls">
                        <button type="button" class="icon-btn edit-btn" data-index="${index}" aria-label="Edit item" title="Edit">${iconEdit}</button>
                        <button type="button" class="icon-btn remove-btn" data-index="${index}" aria-label="Remove item" title="Remove">${iconTrash}</button>
                        <div class="qty-box">
                            <button type="button" class="qty-minus" data-index="${index}" aria-label="Less">−</button>
                            <input type="number" class="qty-input" data-index="${index}" value="${item.qty}" min="1" max="500" aria-label="Amount">
                            <button type="button" class="qty-plus" data-index="${index}" aria-label="More">+</button>
                        </div>
                    </div>`;

        let fontOptions = "";
        for (let font of fonts) {
            fontOptions = fontOptions + `<option value="${font.name}">${font.name}</option>`;
        }
        let colorOptions = "";
        for (let color of textColors) {
            colorOptions = colorOptions + `<option value="${color}">${color}</option>`;
        }

        let methodField = "";
        if (product.method === "both") {
            methodField = `<div class="col-sm-6 col-lg-3">
                    <label class="form-label" for="editMethod${index}">Print type</label>
                    <select class="form-select form-select-sm" id="editMethod${index}">
                        <option value="Engraving">Engraving</option>
                        <option value="Print">Print</option>
                    </select>
                </div>`;
        }

        let textFields = "";
        let photoNote = "";
        let photoFields = "";
        let hideClass = "";
        let textTotal = textEntryCount(item);
        if (item.design === undefined) {
            textFields = `<div class="col-sm-6 col-lg-3">
                        <label class="form-label" for="editText${index}_0">Name or text</label>
                        <input type="text" class="form-control form-control-sm" id="editText${index}_0" maxlength="20">
                        <div class="invalid-feedback">Type 1 to 20 characters.</div>
                    </div>`;
        } else {
            let k = 0;
            for (let entry of item.design) {
                if (entry.type === "text") {
                    textFields = textFields + `<div class="col-sm-6 col-lg-3">
                        <label class="form-label" for="editText${index}_${k}">${entry.label}</label>
                        <input type="text" class="form-control form-control-sm" id="editText${index}_${k}" maxlength="20">
                        <div class="invalid-feedback">Type 1 to 20 characters.</div>
                    </div>`;
                }
                k = k + 1;
            }
            let photoCount = 0;
            k = 0;
            for (let entry of item.design) {
                if (entry.type === "photo") {
                    photoFields = photoFields + `<div class="col-sm-6 col-lg-3">
                        <label class="form-label" for="editPhoto${index}_${k}">${entry.label}</label>
                        <input type="file" class="form-control form-control-sm" id="editPhoto${index}_${k}" accept="image/*">
                        <div class="hint">Now: ${entry.value}</div>
                        <div class="invalid-feedback">Please choose a JPG or PNG photo.</div>
                    </div>`;
                    photoCount = photoCount + 1;
                }
                k = k + 1;
            }
            if (photoCount === 0 && listHas(slotKinds(getAsk(product, item.variant)), "photoopt")) {
                photoFields = `<div class="col-sm-6 col-lg-3">
                        <label class="form-label" for="editPhoto${index}_new">Photo or logo (optional)</label>
                        <input type="file" class="form-control form-control-sm" id="editPhoto${index}_new" accept="image/*">
                        <div class="invalid-feedback">Please choose a JPG or PNG photo.</div>
                    </div>`;
            }
            if (photoFields !== "") {
                photoNote = '<p class="hint">To keep the current photo, leave the photo box empty.</p>';
            }
        }
        let colorHide = "";
        if (textTotal === 0) {
            hideClass = "hidden-field";
        }
        if (textTotal === 0 || item.method === "Engraving") {
            colorHide = "hidden-field";
        }
        editBox = `<div class="edit-box" id="editBox${index}" style="display:none">
                <p class="option-label">Edit personalization</p>
                <div class="row g-2">
                    ${textFields}
                    ${photoFields}
                    <div class="col-sm-6 col-lg-3 ${hideClass}">
                        <label class="form-label" for="editFont${index}">Font</label>
                        <select class="form-select form-select-sm" id="editFont${index}">${fontOptions}</select>
                    </div>
                    <div class="col-sm-6 col-lg-3 ${colorHide}" id="editColorBox${index}">
                        <label class="form-label" for="editColor${index}">Text color</label>
                        <select class="form-select form-select-sm" id="editColor${index}">${colorOptions}</select>
                    </div>
                    ${methodField}
                </div>
                ${photoNote}
                <div class="edit-buttons">
                    <button type="button" class="btn btn-small save-edit-btn" data-index="${index}">Save</button>
                    <button type="button" class="btn btn-small btn-outline cancel-edit-btn" data-index="${index}">Cancel</button>
                </div>
            </div>`;
    }

    // ADDED: an optional instructions box for each item. It only shows in the Order Summary (step 2).
    // The text itself is put in the box later (in showCart) with .value, so what the customer typed is never read as HTML.
    // Lesson: forms (textarea), template strings
    let noteBox = "";
    if (withButtons && editInSummary) {
        noteBox = `<div class="item-note">
                        <label class="form-label" for="itemNote${index}">Instructions for this item (optional)</label>
                        <textarea class="form-control form-control-sm item-note-input" id="itemNote${index}" data-index="${index}" rows="2" maxlength="200" placeholder="Example: Please gift-wrap this one."></textarea>
                        <div class="hint"><span id="itemNoteCount${index}">0</span> / 200</div>
                    </div>`;
    }

    return `<div class="cart-item">
                <img src="${getVariantImg(product, item.variant)}" alt="${altFor(getVariantImg(product, item.variant), product.name)}">
                <div class="cart-info">
                    <h3>${product.name}</h3>
                    <p class="cart-price">${priceText}</p>
                    <p class="cart-options">${options}</p>
                    <p class="cart-options cart-personal"></p>
                    ${bulkNote}
                    ${controls}
                    ${editBox}
                    ${noteBox}
                </div>
            </div>`;
}

// showCart: draws the cart, the totals and connects the amount, edit, save and remove buttons.
function showCart() {
    saveCart();
    let html = "";
    for (let i = 0; i < cart.length; i++) {
        html = html + cartItemHTML(cart[i], i, true);
    }
    if (cart.length === 0) {
        html = '<p class="empty-note">Your cart is empty. <a href="products.html">Shop products</a></p>';
    }
    let box = cartList;
    let otherBox = summaryList;
    if (editInSummary) {
        box = summaryList;
        otherBox = cartList;
    }
    otherBox.innerHTML = "";
    box.innerHTML = html;
    fillPersonalText(box);

    let count = 0;
    for (let child of box.children) {
        if (child.className === "cart-item") {
            count = count + 1;
        }
    }
    document.getElementById("cartCount").textContent = count;

    const totals = computeTotals();
    document.getElementById("orderTotal").textContent = formatPeso(totals.orderTotal);
    document.getElementById("discount").textContent = "− " + formatPeso(totals.discount);
    document.getElementById("grandTotal").textContent = formatPeso(totals.total);
    document.getElementById("sumOrderTotal").textContent = formatPeso(totals.orderTotal);
    document.getElementById("sumDiscount").textContent = "− " + formatPeso(totals.discount);
    document.getElementById("sumGrandTotal").textContent = formatPeso(totals.total);

    for (let i = 0; i < cart.length; i++) {
        if (cart[i].design === undefined) {
            document.getElementById("editText" + i + "_0").value = cart[i].text;
        } else {
            for (let k = 0; k < cart[i].design.length; k++) {
                if (cart[i].design[k].type === "text") {
                    document.getElementById("editText" + i + "_" + k).value = cart[i].design[k].value;
                }
            }
        }
        document.getElementById("editFont" + i).value = cart[i].font;
        if (cart[i].textColor === "") {
            document.getElementById("editColor" + i).value = "White";
        } else {
            document.getElementById("editColor" + i).value = cart[i].textColor;
        }
        const methodBox = document.getElementById("editMethod" + i);
        if (methodBox !== null) {
            methodBox.value = cart[i].method;
            methodBox.addEventListener("change", function () {
                const colorCol = document.getElementById("editColorBox" + i);
                if (methodBox.value === "Engraving" || textEntryCount(cart[i]) === 0) {
                    colorCol.style.display = "none";
                } else {
                    colorCol.style.display = "block";
                }
            });
        }
    }

    // ADDED: fill each instructions box, count the characters, and save the note on the item as the customer types.
    // Lesson: DOM events ("input"), saving to sessionStorage
    const noteBoxes = document.getElementsByClassName("item-note-input");
    for (let noteInput of noteBoxes) {
        const i = Number(noteInput.getAttribute("data-index"));
        if (cart[i].note === undefined) {
            cart[i].note = "";
        }
        noteInput.value = cart[i].note;
        document.getElementById("itemNoteCount" + i).textContent = cart[i].note.length;
        noteInput.addEventListener("input", function () {
            cart[i].note = noteInput.value;
            document.getElementById("itemNoteCount" + i).textContent = noteInput.value.length;
            saveCart();
        });
    }

    const minusButtons = document.getElementsByClassName("qty-minus");
    for (let button of minusButtons) {
        button.addEventListener("click", function () {
            const i = Number(button.getAttribute("data-index"));
            if (cart[i].qty > 1) {
                cart[i].qty = cart[i].qty - 1;
            }
            showCart();
        });
    }

    const plusButtons = document.getElementsByClassName("qty-plus");
    for (let button of plusButtons) {
        button.addEventListener("click", function () {
            const i = Number(button.getAttribute("data-index"));
            if (cart[i].qty < 500) {
                cart[i].qty = cart[i].qty + 1;
            }
            showCart();
        });
    }

    const qtyInputs = document.getElementsByClassName("qty-input");
    for (let box of qtyInputs) {
        box.addEventListener("change", function () {
            const i = Number(box.getAttribute("data-index"));
            limitAmount(box);
            if (isValidAmount(box.value)) {
                cart[i].qty = Number(box.value);
            }
            showCart();
        });
    }

    const editButtons = document.getElementsByClassName("edit-btn");
    for (let button of editButtons) {
        button.addEventListener("click", function () {
            const box = document.getElementById("editBox" + button.getAttribute("data-index"));
            if (box.style.display === "none") {
                box.style.display = "block";
            } else {
                box.style.display = "none";
            }
        });
    }

    const saveButtons = document.getElementsByClassName("save-edit-btn");
    for (let button of saveButtons) {
        button.addEventListener("click", function () {
            const i = Number(button.getAttribute("data-index"));
            let allOk = true;
            const newValues = [];
            let addedPhoto = "";
            if (cart[i].design === undefined) {
                const oneBox = document.getElementById("editText" + i + "_0");
                const oneText = oneBox.value.trim();
                const oneOk = oneText.length >= 1 && oneText.length <= 20;
                showFieldState(oneBox, oneOk);
                allOk = oneOk;
                cart[i].text = oneText;
            } else {
                for (let k = 0; k < cart[i].design.length; k++) {
                    if (cart[i].design[k].type === "text") {
                        const textBox = document.getElementById("editText" + i + "_" + k);
                        const newText = textBox.value.trim();
                        const textOk = newText.length >= 1 && newText.length <= 20;
                        showFieldState(textBox, textOk);
                        if (!textOk) {
                            allOk = false;
                        }
                        newValues.push({ index: k, value: newText });
                    }
                    if (cart[i].design[k].type === "photo") {
                        const photoBox = document.getElementById("editPhoto" + i + "_" + k);
                        if (photoBox.files.length > 0) {
                            const photoOk = /\.(jpe?g|png)$/i.test(photoBox.files[0].name);
                            showFieldState(photoBox, photoOk);
                            if (!photoOk) {
                                allOk = false;
                            } else {
                                newValues.push({ index: k, value: photoBox.files[0].name });
                            }
                        }
                    }
                }
                const newPhotoBox = document.getElementById("editPhoto" + i + "_new");
                if (newPhotoBox !== null && newPhotoBox.files.length > 0) {
                    const newPhotoOk = /\.(jpe?g|png)$/i.test(newPhotoBox.files[0].name);
                    showFieldState(newPhotoBox, newPhotoOk);
                    if (!newPhotoOk) {
                        allOk = false;
                    } else {
                        addedPhoto = newPhotoBox.files[0].name;
                    }
                }
            }
            if (!allOk) {
                return;
            }

            for (let change of newValues) {
                cart[i].design[change.index].value = change.value;
            }
            if (addedPhoto !== "") {
                cart[i].design.push({ label: "Photo or logo", value: addedPhoto, type: "photo" });
            }
            if (cart[i].design !== undefined) {
                cart[i].text = "";
                for (let entry of cart[i].design) {
                    if (entry.type === "text" && cart[i].text === "") {
                        cart[i].text = entry.value;
                    }
                }
            }
            cart[i].font = document.getElementById("editFont" + i).value;
            cart[i].textColor = document.getElementById("editColor" + i).value;
            const methodBox = document.getElementById("editMethod" + i);
            if (methodBox !== null) {
                cart[i].method = methodBox.value;
            }
            if (cart[i].method === "Engraving") {
                cart[i].textColor = "";
            }
            showCart();
        });
    }

    const cancelButtons = document.getElementsByClassName("cancel-edit-btn");
    for (let button of cancelButtons) {
        button.addEventListener("click", function () {
            document.getElementById("editBox" + button.getAttribute("data-index")).style.display = "none";
        });
    }

    const removeButtons = document.getElementsByClassName("remove-btn");
    for (let button of removeButtons) {
        button.addEventListener("click", function () {
            const removeIndex = Number(button.getAttribute("data-index"));
            const product = getProductById(cart[removeIndex].productId);

            showPopup("Remove this item?",
                product.name + " will be removed from your cart.",
                '<button type="button" class="btn" id="confirmRemove">Yes, remove</button>' +
                '<button type="button" class="btn btn-outline popup-close">Cancel</button>');

            document.getElementById("confirmRemove").addEventListener("click", function () {
                let newCart = [];
                for (let i = 0; i < cart.length; i++) {
                    if (i !== removeIndex) {
                        newCart.push(cart[i]);
                    }
                }
                cart = newCart;
                popup.style.display = "none";
                showCart();
            });
        });
    }
}

if (cartList !== null) {
    showCart();
}

// CHECKOUT STEPS: 1 cart, 2 summary, 3 your details, 4 receipt.
// showStep shows one step and hides the others.
function showStep(stepNumber) {

    for (let i = 1; i <= 6; i++) {
        const panel = document.getElementById("step" + i);
        if (i === stepNumber) {
            panel.style.display = "block";
        } else {
            panel.style.display = "none";
        }
    }

    for (let i = 1; i <= 3; i++) {
        const tab = document.getElementById("stepTab" + i);
        if (i === stepNumber || stepNumber > 3) {
            tab.className = "step-item active";
        } else {
            tab.className = "step-item";
        }
    }

    const titles = ["", "Shopping Cart", "Order Summary", "Order Confirmation",
                    "Order Receipt", "Order Details", "Payment"];
    document.getElementById("cartTitle").textContent = titles[stepNumber];

    const navLinks = document.querySelectorAll(".main-nav a");
    navLinks.forEach(function (link) {
        link.removeAttribute("aria-current");
        const wanted = stepNumber === 5 ? "orders.html" : "products.html";
        if (link.getAttribute("href") === wanted) {
            link.setAttribute("aria-current", "page");
        }
    });
    scrollToTop();
}

// openCartStart: when the customer came from "Buy Now", open the Order Summary (step 2) right away.
function openCartStart() {
    let wanted = "";
    try {
        wanted = sessionStorage.getItem("kcbStep");
        sessionStorage.removeItem("kcbStep");
    } catch (error) {
        wanted = "";
    }
    if (wanted === "summary" && cart.length > 0) {
        editInSummary = true;
        showCart();
        showStep(2);
        if (cartHasDiscount()) {
            showDiscountPopup();
        }
    }
}

if (cartList !== null) {
    openCartStart();
}

if (cartList !== null) {
    document.getElementById("toCheckout").addEventListener("click", function () {
        if (cart.length === 0) {
            showPopup("Your cart is empty", "Please add an item first.",
                '<a class="btn" href="products.html">Shop Products</a>');
            return;
        }
        editInSummary = true;
        showCart();
        showStep(2);
        if (cartHasDiscount()) {
            showDiscountPopup();
        }
    });
    document.getElementById("backToCart").addEventListener("click", function () {
        editInSummary = false;
        showCart();
        showStep(1);
    });
    document.getElementById("confirmOrder").addEventListener("click", function () {
        if (cart.length === 0) {
            showPopup("Your order is empty", "Please add an item first.",
                '<a class="btn" href="products.html">Shop Products</a>');
            return;
        }
        showStep(3);
    });
    document.getElementById("backToSummary").addEventListener("click", function () {
        showStep(2);
    });
}

// CHECKOUT FORM (step 3)
const checkoutForm = document.getElementById("checkoutForm");

// getCheckedValue: the value of the checked radio button in a group.
function getCheckedValue(groupName) {
    let value = "";
    const radios = document.querySelectorAll('input[name="' + groupName + '"]');
    radios.forEach(function (radio) {
        if (radio.checked) {
            value = radio.value;
        }
    });
    return value;
}

if (checkoutForm !== null) {
    // Regular Expressions for checking the form fields.
    const namePattern = /^[A-Za-zÑñ .'-]+$/;
    const mobilePattern = /^09\d{9}$/;

    // On submit: check every field, show the red errors, or place the order.
    checkoutForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const feedback = document.getElementById("checkoutFeedback");

        // Read the fields, then collect error messages in a list
        const fullName = document.getElementById("fullName").value.trim();
        const contactNo = document.getElementById("contactNo").value.trim();
        const email = document.getElementById("email").value.trim();
        const address = document.getElementById("address").value.trim();
        const payment = getCheckedValue("payment");
        const claiming = getCheckedValue("claiming");
        const errors = [];

        if (fullName === "") {
            errors.push("Full name is required.");
        } else if (!namePattern.test(fullName)) {
            errors.push("Full name can only have letters and spaces.");
        }
        showFieldState(document.getElementById("fullName"), fullName !== "" && namePattern.test(fullName));

        if (contactNo === "") {
            errors.push("Contact number is required.");
        } else if (!mobilePattern.test(contactNo)) {
            errors.push("Contact number must be 11 digits starting with 09.");
        }
        showFieldState(document.getElementById("contactNo"), mobilePattern.test(contactNo));

        if (email === "") {
            errors.push("Email is required.");
        } else if (emailProblem(email) !== "") {
            errors.push(emailProblem(email));
        }
        showFieldState(document.getElementById("email"), email !== "" && emailProblem(email) === "");

        if (payment === "") {
            errors.push("Please choose a payment method (GCash or Bank Transfer).");
        }
        if (claiming === "") {
            errors.push("Please choose Delivery or Pick-up.");
        }
        const claimRadios = document.querySelectorAll('input[name="claiming"]');
        claimRadios.forEach(function (radio) {
            radio.classList.toggle("is-invalid", claiming === "");
        });
        const paymentRadios = document.querySelectorAll('input[name="payment"]');
        paymentRadios.forEach(function (radio) {
            radio.classList.toggle("is-invalid", payment === "");
        });

        const addressBox = document.getElementById("address");
        if (claiming === "Delivery") {
            if (address.length < 10) {
                errors.push("Please type your full delivery address (at least 10 characters).");
            }
            showFieldState(addressBox, address.length >= 10);
        } else {
            clearFieldState(addressBox);
        }

        if (errors.length > 0) {
            feedback.className = "feedback";
            showPopup("Please check your details", errors.join("\n"),
                '<button type="button" class="btn popup-close">OK</button>');
            return;
        }

        feedback.className = "feedback";
        const newOrderId = "KCB-000" + (orders.length + 1);

        lastOrder = {
            orderId: newOrderId,
            date: todayText(),
            name: fullName,
            contact: contactNo,
            email: email,
            address: address,
            payment: payment,
            claiming: claiming,
            items: cart,
            totals: computeTotals()
        };

        const firstStatus = "Confirming Payment";
        lastOrder.status = firstStatus;

        let allDetails = [];
        let allQty = 0;
        let allNotes = [];
        for (let item of cart) {
            // ADDED: remember each item's instructions (if any) so My Orders can show them
            if (item.note !== undefined && item.note.trim() !== "") {
                allNotes.push({ name: getProductById(item.productId).name, note: item.note.trim() });
            }
            let detailLine = item.variant + " / " + personalText(item);
            if (cart.length > 1) {
                detailLine = detailLine + " × " + item.qty;
            }
            allDetails.push(detailLine);
            allQty = allQty + item.qty;
        }
        orders.push({
            orderId: newOrderId, productId: cart[0].productId, more: cart.length - 1,
            details: allDetails.join("  |  "), qty: allQty, total: lastOrder.totals.total,
            notes: allNotes,
            placed: todayText(), status: "In Progress", statusLabel: firstStatus,
            steps: [{ label: "Order Placed", date: todayText() }, { label: firstStatus, date: todayText() }]
        });
        saveOrders();

        showPopup("Purchase Successful!",
            "Thank you, " + fullName + "! Your order " + newOrderId + " has been placed.",
            '<button type="button" class="btn popup-close" id="viewReceipt">View My Receipt</button>');
        document.getElementById("viewReceipt").addEventListener("click", function () {
            showQrScreen();
        });
    });
}

// lastOrder remembers the order just placed for the receipt.
let lastOrder = null;

// showQrScreen: for GCash and Bank Transfer, shows the QR code (step 6) before the receipt.
function showQrScreen() {
    popup.style.display = "none";
    document.getElementById("qrOrderId").textContent = "Order ID: " + lastOrder.orderId;
    document.getElementById("qrMethod").textContent = "Pay through " + lastOrder.payment;
    document.getElementById("qrAmount").textContent = formatPeso(lastOrder.totals.total);
    // ADDED: dummy payment details under the QR. Lessons used: if / else (pick GCash or bank text), getElementById, textContent (DOM).
    document.getElementById("detailName").textContent = "KCB Shop";
    if (lastOrder.payment === "GCash") {
        document.getElementById("qrApp").textContent = "GCash";
        document.getElementById("detailBankLabel").textContent = "Pay with:";
        document.getElementById("detailBank").textContent = "GCash";
        document.getElementById("detailNumberLabel").textContent = "GCash Number:";
        document.getElementById("detailNumber").textContent = "0900 000 0000";
    } else {
        document.getElementById("qrApp").textContent = "banking";
        document.getElementById("detailBankLabel").textContent = "Bank:";
        document.getElementById("detailBank").textContent = "Sample Bank";
        document.getElementById("detailNumberLabel").textContent = "Account Number:";
        document.getElementById("detailNumber").textContent = "0000 0000 0000";
    }
    showStep(6);
}

// showReceipt: fills the receipt (step 4).
function showReceipt() {

    document.getElementById("rcptOrderId").textContent = lastOrder.orderId;
    document.getElementById("rcptDate").textContent = lastOrder.date;
    document.getElementById("rcptName").textContent = lastOrder.name;
    document.getElementById("rcptContact").textContent = lastOrder.contact;
    document.getElementById("rcptEmail").textContent = lastOrder.email;
    document.getElementById("rcptPayment").textContent = lastOrder.payment;
    document.getElementById("rcptStatus").textContent = lastOrder.status;
    document.getElementById("rcptClaiming").textContent = lastOrder.claiming;

    document.getElementById("rcptAddressRow").style.display = "flex";
    if (lastOrder.claiming === "Delivery") {
        document.getElementById("rcptAddressLabel").textContent = "Address:";
        document.getElementById("rcptAddress").textContent = lastOrder.address;
    } else {
        document.getElementById("rcptAddressLabel").textContent = "Pick-up address:";
        document.getElementById("rcptAddress").textContent = pickupAddressText;
    }

    let rows = "";
    for (let item of lastOrder.items) {
        const product = getProductById(item.productId);
        const regular = getVariantPrice(product, item.variant);

        rows = rows + `<tr>
                <td><strong>${product.name}</strong><br><span class="hint rcpt-details"></span><br><span class="hint rcpt-note"></span></td>
                <td>${item.qty}</td>
                <td>${formatPeso(regular)}</td>
                <td>${formatPeso(regular * item.qty)}</td>
            </tr>`;
    }
    const rcptItems = document.getElementById("rcptItems");
    rcptItems.innerHTML = rows;

    for (let i = 0; i < lastOrder.items.length; i++) {
        const item = lastOrder.items[i];
        const product = getProductById(item.productId);
        const regular = getVariantPrice(product, item.variant);
        const unit = getUnitPrice(product, regular, item.qty);

        let details = item.variant;
        if (item.color !== "") {
            details = item.color + " / " + details;
        }
        details = details + " / " + personalText(item);
        if (unit < regular) {
            details = details + " / bulk price " + formatPeso(unit) + " each";
        }
        rcptItems.children[i].querySelector(".rcpt-details").textContent = details;

        // ADDED: the customer's instructions for this item (shown only when they typed one)
        const noteLine = rcptItems.children[i].querySelector(".rcpt-note");
        if (item.note !== undefined && item.note.trim() !== "") {
            noteLine.textContent = "Instructions: " + item.note.trim();
        } else {
            noteLine.previousElementSibling.remove();
            noteLine.remove();
        }
    }

    document.getElementById("rcptOrderTotal").textContent = formatPeso(lastOrder.totals.orderTotal);
    document.getElementById("rcptDiscount").textContent = "− " + formatPeso(lastOrder.totals.discount);
    document.getElementById("rcptTotal").textContent = formatPeso(lastOrder.totals.total);

    let note = "⏳ Your order is now being processed. We will message you at " +
               lastOrder.contact + " once your item is ready. ";
    note = note + "Please send " + formatPeso(lastOrder.totals.total) + " through " + lastOrder.payment +
           ". We start making your item once your payment is confirmed.";
    document.getElementById("rcptNote").textContent = note;

    cart = [];
    showCart();

    showStep(4);
}

// showNewOrderDetails: shows the details of the order just placed.
function showNewOrderDetails() {

    const firstProduct = getProductById(lastOrder.items[0].productId);
    let title = firstProduct.name;
    if (lastOrder.items.length > 1) {
        title = title + " + " + (lastOrder.items.length - 1) + " more item(s)";
    }
    document.getElementById("newDetailProduct").textContent = title;
    document.getElementById("newDetailOrderId").textContent = "Order ID: " + lastOrder.orderId;
    document.getElementById("newDetailInfo").textContent =
        formatPeso(lastOrder.totals.total) + " · " + lastOrder.payment + " · " + lastOrder.claiming;
    document.getElementById("newDetailStatus").textContent = lastOrder.status;

    // CHANGED: step 4 and the message under the steps now depend on Delivery or Pick-up.
    // Delivery: ... Ready for Delivery > Picked up by Courier > Item Delivered
    // Pick-up:  ... Ready for Pick-up > Picked up by Customer (no courier step)
    // Lesson: if / else and arrays (push)
    let steps = ["Order Placed", "Confirming Payment", "Preparing Item"];
    let timelineHint = "";
    if (lastOrder.claiming === "Delivery") {
        steps.push("Ready for Delivery");
        steps.push("Picked up by Courier");
        steps.push("Item Delivered");
        timelineHint = "We will message you once your item is ready for delivery.";
    } else {
        steps.push("Ready for Pick-up");
        steps.push("Picked up by Customer");
        timelineHint = "We will message you once your item is ready for pick-up.";
    }
    document.getElementById("newTimelineHint").textContent = timelineHint;

    let html = "";
    for (let i = 0; i < steps.length; i++) {
        if (i < 2) {
            html = html + `<li><strong>${steps[i]}</strong><span>${todayText()}</span></li>`;
        } else {
            html = html + `<li class="pending"><strong>${steps[i]}</strong><span>Waiting</span></li>`;
        }
    }
    document.getElementById("newTimeline").innerHTML = html;

    showStep(5);
}

// The shop's pick-up address (shown when the customer chooses Pick-up).
const pickupAddressText = "Blk 5 Lot 6 Phase G, Merchant Street, Barangay Narra, City of San Jose del Monte, Bulacan";

// showAddressBox: Delivery shows the address box, Pick-up shows the shop's pick-up address instead.
function showAddressBox() {
    const box = document.getElementById("addressGroup");
    const pickupBox = document.getElementById("pickupInfo");
    const chosen = getCheckedValue("claiming");
    document.getElementById("pickupAddress").textContent = pickupAddressText;
    box.style.display = chosen === "Delivery" ? "block" : "none";
    pickupBox.style.display = chosen === "Pick-up" ? "block" : "none";
    if (chosen !== "Delivery") {
        clearFieldState(document.getElementById("address"));
    }
}

if (checkoutForm !== null) {
    document.getElementById("claimDelivery").addEventListener("change", showAddressBox);
    document.getElementById("claimPickup").addEventListener("change", showAddressBox);
    showAddressBox();
    document.getElementById("toOrderDetails").addEventListener("click", function () {
        showNewOrderDetails();
    });
    document.getElementById("backToReceipt").addEventListener("click", function () {
        showStep(4);
    });
    document.getElementById("qrPaid").addEventListener("click", function () {
        showReceipt();
    });
}

// SECTION 5: MY ORDERS PAGE
const ordersList = document.getElementById("ordersList");
let orderFilter = "All";
let openOrderIndex = 0;

// showOrders: lists the orders that match the chosen status tab.
function showOrders() {
    let html = "";
    let shown = 0;

    for (let i = 0; i < orders.length; i++) {
        const order = orders[i];

        if (orderFilter === "All" || order.status === orderFilter) {
            const product = getProductById(order.productId);

            let badgeClass = "status-badge in-progress";
            if (order.status === "Delivered") {
                badgeClass = "status-badge delivered";
            } else if (order.status === "Cancelled") {
                badgeClass = "status-badge cancelled";
            }

            html = html + `<div class="order-row">
                    <span class="order-qty">${order.qty}</span>
                    <img src="${product.img}" alt="${altFor(product.img, product.name)}">
                    <div class="order-info">
                        <h3>${product.name}${order.more > 0 ? " + " + order.more + " more" : ""}</h3>
                        <p>${formatPeso(order.total)}</p>
                        <p class="hint">Order ID: ${order.orderId} · Placed on: ${order.placed}</p>
                    </div>
                    <div class="order-actions">
                        <span class="${badgeClass}">${order.statusLabel}</span>
                        <button type="button" class="btn btn-small btn-outline track-btn" data-index="${i}">Track Order</button>${order.status === "In Progress" ? `
                        <button type="button" class="btn btn-small btn-outline cancel-order-btn" data-index="${i}">Cancel Order</button>` : ""}
                    </div>
                </div>`;
            shown = shown + 1;
        }
    }

    if (shown === 0) {
        html = '<p class="empty-note">No orders here.</p>';
    }
    ordersList.innerHTML = html;
    document.getElementById("orderCount").textContent = orders.length;

    const trackButtons = document.getElementsByClassName("track-btn");
    for (let button of trackButtons) {
        button.addEventListener("click", function () {
            showOrderDetail(Number(button.getAttribute("data-index")));
        });
    }

    const cancelButtons = document.getElementsByClassName("cancel-order-btn");
    for (let button of cancelButtons) {
        button.addEventListener("click", function () {
            askCancelOrder(Number(button.getAttribute("data-index")));
        });
    }
}

// askCancelOrder: asks the customer to confirm, then cancels the order (only orders still "In Progress").
function askCancelOrder(index) {
    const order = orders[index];
    showPopup("Cancel this order?",
        "Order <strong>" + order.orderId + "</strong> will be cancelled. This cannot be undone.",
        '<button type="button" class="btn" id="confirmCancel">Yes, cancel order</button>' +
        '<button type="button" class="btn btn-outline popup-close">Keep order</button>', true);

    document.getElementById("confirmCancel").addEventListener("click", function () {
        order.status = "Cancelled";
        order.statusLabel = "Order Cancelled";
        order.steps.push({ label: "Order Cancelled", date: todayText() });
        saveOrders();
        popup.style.display = "none";
        showOrders();
        if (document.getElementById("orderDetail").style.display === "block") {
            showOrderDetail(index);
        }
    });
}

// showOrderDetail: shows the progress steps and details of one order.
function showOrderDetail(index) {
    const order = orders[index];
    const product = getProductById(order.productId);

    document.getElementById("detailProduct").textContent = product.name + (order.more > 0 ? " + " + order.more + " more" : "");
    document.getElementById("detailOrderId").textContent = "Order ID: " + order.orderId;
    document.getElementById("detailStatus").textContent = order.statusLabel;
    if (order.status === "Delivered") {
        document.getElementById("detailStatus").className = "status-badge delivered";
    } else if (order.status === "Cancelled") {
        document.getElementById("detailStatus").className = "status-badge cancelled";
    } else {
        document.getElementById("detailStatus").className = "status-badge in-progress";
    }
    openOrderIndex = index;
    document.getElementById("detailInfo").textContent = order.details + " × " + order.qty;

    // ADDED: show the customer's instructions for each item (if they wrote any). textContent keeps the typed text safe.
    const detailNotes = document.getElementById("detailNotes");
    detailNotes.innerHTML = "";
    if (order.notes !== undefined) {
        for (let entry of order.notes) {
            const line = document.createElement("p");
            line.className = "hint";
            line.textContent = "Instructions for " + entry.name + ": " + entry.note;
            detailNotes.appendChild(line);
        }
    }

    let html = "";
    for (let step of order.steps) {
        html = html + `<li><strong>${step.label}</strong><span>${step.date}</span></li>`;
    }
    document.getElementById("timeline").innerHTML = html;

    if (order.status === "Delivered") {
        document.getElementById("writeReview").style.display = "inline-block";
    } else {
        document.getElementById("writeReview").style.display = "none";
    }

    if (order.status === "In Progress") {
        document.getElementById("cancelOrder").style.display = "inline-block";
    } else {
        document.getElementById("cancelOrder").style.display = "none";
    }

    document.getElementById("ordersView").style.display = "none";
    document.getElementById("orderDetail").style.display = "block";
}

if (ordersList !== null) {
    const orderTabs = document.querySelectorAll(".order-tab");
    orderTabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
            orderTabs.forEach(function (t) {
                t.className = "order-tab";
            });
            tab.className = "order-tab active";
            orderFilter = tab.getAttribute("data-status");

            document.getElementById("orderDetail").style.display = "none";
            document.getElementById("ordersView").style.display = "block";
            showOrders();
        });
    });

    document.getElementById("cancelOrder").addEventListener("click", function () {
        askCancelOrder(openOrderIndex);
    });

    document.getElementById("backToOrders").addEventListener("click", function () {
        document.getElementById("orderDetail").style.display = "none";
        document.getElementById("ordersView").style.display = "block";
    });

    showOrders();
}

// SECTION 6: REVIEWS PAGE
const reviewCategory = document.getElementById("reviewCategory");
let reviewProduct = null;

// stars: turns a rating like 4 into ★★★★☆.
function stars(rating) {
    let text = "";
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            text = text + "★";
        } else {
            text = text + "☆";
        }
    }
    return text;
}

// average: the average rating (sum divided by count).
function average(sum, count) {
    let tenths = 0;
    while ((tenths + 1) * count <= sum * 10) {
        tenths = tenths + 1;
    }
    const whole = (tenths - (tenths % 10)) / 10;
    return whole + "." + (tenths % 10);
}

// showReviews: lists the reviews of the chosen product.
function showReviews() {

    let list = [];
    let sum = 0;
    for (let review of sampleReviews) {
        if (review.productId === reviewProduct.id) {
            list.push(review);
            sum = sum + review.rating;
        }
    }

    if (list.length === 0) {
        document.getElementById("ratingBadge").textContent = "No reviews yet";
    } else {
        document.getElementById("ratingBadge").textContent =
            average(sum, list.length) + " " + stars(5) + " (" + list.length + ")";
    }

    let html = "";
    for (let i = 0; i < list.length; i++) {
        html = html + `<article class="review-card">
                <p class="review-name"></p>
                <p class="stars">${stars(list[i].rating)}</p>
                <p class="review-product"></p>
                <p class="hint review-details"></p>
                <p class="review-text"></p>
                <img class="review-photo" alt="">
            </article>`;
    }
    if (list.length === 0) {
        html = '<p class="empty-note">Be the first to review this product!</p>';
    }
    const reviewList = document.getElementById("reviewList");
    reviewList.innerHTML = html;

    for (let i = 0; i < list.length; i++) {
        const card = reviewList.children[i];
        card.querySelector(".review-name").textContent = list[i].name;
        card.querySelector(".review-product").textContent = reviewProduct.name;
        const detailsLine = card.querySelector(".review-details");
        if (list[i].details === "" || list[i].details === reviewProduct.name) {
            detailsLine.style.display = "none";
        } else {
            detailsLine.textContent = list[i].details;
        }
        card.querySelector(".review-text").textContent = list[i].text;
        const photoBox = card.querySelector(".review-photo");
        if (list[i].photo !== undefined) {
            photoBox.setAttribute("src", list[i].photo);
            photoBox.setAttribute("alt", "Photo from " + list[i].name);
            photoBox.style.display = "block";
        } else {
            photoBox.style.display = "none";
        }
    }
}

// ratingOf: total stars and number of reviews of one product.
function ratingOf(productId) {
    let count = 0;
    let sum = 0;
    for (let review of sampleReviews) {
        if (review.productId === productId) {
            count = count + 1;
            sum = sum + review.rating;
        }
    }
    return { count: count, sum: sum };
}

// fillRatingTags: writes the rating tag and review count on every product card.
function fillRatingTags() {
    const tags = document.getElementsByClassName("rating-tag");
    for (let tag of tags) {
        const info = ratingOf(Number(tag.getAttribute("data-id")));
        if (info.count === 0) {
            tag.textContent = "0";
            tag.className = "rating-tag no-rating";
        } else {
            tag.textContent = average(info.sum, info.count);
            tag.className = "rating-tag";
        }
    }
    const lines = document.getElementsByClassName("review-count");
    for (let line of lines) {
        const info = ratingOf(Number(line.getAttribute("data-id")));
        if (info.count === 0) {
            line.textContent = "No reviews yet";
        } else if (info.count === 1) {
            line.textContent = "1 review";
        } else {
            line.textContent = info.count + " reviews";
        }
    }
}

// isBetter: true when product a should come before product b for the chosen sort.
// Used by the insertion sort below.
function isBetter(a, b, sortBy) {
    if (sortBy === "most") {
        return a.count > b.count;
    }

    if (a.count === 0) {
        return false;
    }
    if (b.count === 0) {
        return true;
    }

    if (a.sum * b.count === b.sum * a.count) {
        return a.count > b.count;
    }
    return a.sum * b.count > b.sum * a.count;
}

// LOGIN FOR REVIEWS: only a logged-in customer can write a review.
// The login itself is on the Products page, so this page only reads the saved login (sessionStorage "kcbUser").
// Lesson: sessionStorage, JSON.parse, if/else, try/catch, DOM display.
function reviewUser() {
    try {
        const saved = sessionStorage.getItem("kcbUser");
        if (saved !== null) {
            return JSON.parse(saved);
        }
    } catch (error) {
        return null;
    }
    return null;
}

// showReviewFormOrLogin: shows the form for a logged-in customer (with the name filled in), or the "please log in" box.
function showReviewFormOrLogin() {
    const user = reviewUser();
    const form = document.getElementById("reviewForm");
    const needLogin = document.getElementById("reviewLoginNeeded");
    if (user === null) {
        form.style.display = "none";
        needLogin.style.display = "block";
    } else {
        form.style.display = "block";
        needLogin.style.display = "none";
        const nameBox = document.getElementById("reviewerName");
        if (nameBox.value.trim() === "") {
            nameBox.value = user.name;
        }
    }
}

// REVIEW OPTIONS: the boxes under "What did you order?" depend on the product.
// A product only shows the rows it really has (type, size/option, color).
// Lesson: functions, if/else, for loops, arrays; it reuses buildOptionButtons from the Products page.
let reviewGroup = "";
let reviewVariant = "";
let reviewColor = "";

// clearReviewChoice: removes the highlight so nothing is chosen until the customer picks.
function clearReviewChoice(boxId) {
    for (let button of document.getElementById(boxId).children) {
        button.className = "option-btn";
    }
}

// buildReviewColors: shows the color boxes of the chosen size/type (only if the product has colors).
function buildReviewColors() {
    let colorList = reviewProduct.colors;
    for (let variant of reviewProduct.variants) {
        if (variant.label === reviewVariant && variant.colors !== undefined) {
            colorList = variant.colors;
        }
    }
    const colorRow = document.getElementById("reviewColorRow");
    reviewColor = "";
    if (reviewVariant === "" || !colorList) {
        colorRow.style.display = "none";
    } else if (colorList.length === 1) {
        reviewColor = colorList[0];
        colorRow.style.display = "none";
    } else {
        colorRow.style.display = "block";
        buildOptionButtons(colorList, "reviewColorOptions", function (value) {
            reviewColor = value;
        });
        clearReviewChoice("reviewColorOptions");
    }
}

// buildReviewSizes: shows the size/option boxes (only the ones of the chosen type).
function buildReviewSizes() {
    const sizeRow = document.getElementById("reviewSizeRow");
    const hasGroups = reviewProduct.variants[0].group !== undefined;
    let labels = [];
    let names = [];
    for (let variant of reviewProduct.variants) {
        if (!hasGroups || variant.group === reviewGroup) {
            labels.push(variant.label);
            if (variant.short !== undefined) {
                names.push(variant.short);
            } else {
                names.push(variant.label);
            }
        }
    }
    reviewVariant = "";
    if (hasGroups && reviewGroup === "") {
        sizeRow.style.display = "none";
    } else if (labels.length === 1) {
        reviewVariant = labels[0];
        sizeRow.style.display = "none";
    } else {
        sizeRow.style.display = "block";
        document.getElementById("reviewSizeName").textContent =
            reviewProduct.optionName === undefined ? "Option" : reviewProduct.optionName;
        buildOptionButtons(labels, "reviewSizeOptions", function (value) {
            reviewVariant = value;
            buildReviewColors();
        }, names);
        clearReviewChoice("reviewSizeOptions");
    }
    buildReviewColors();
}

// buildReviewOptions: builds the rows for the product that is open.
function buildReviewOptions() {
    const groupRow = document.getElementById("reviewGroupRow");
    reviewGroup = "";
    if (reviewProduct.variants[0].group !== undefined) {
        groupRow.style.display = "block";
        document.getElementById("reviewGroupName").textContent =
            reviewProduct.groupName === undefined ? "Type" : reviewProduct.groupName;
        let groupList = [];
        for (let variant of reviewProduct.variants) {
            if (!listHas(groupList, variant.group)) {
                groupList.push(variant.group);
            }
        }
        buildOptionButtons(groupList, "reviewGroupOptions", function (value) {
            reviewGroup = value;
            buildReviewSizes();
        });
        clearReviewChoice("reviewGroupOptions");
    } else {
        groupRow.style.display = "none";
    }
    buildReviewSizes();
    const anyRow = document.getElementById("reviewGroupRow").style.display === "block" ||
                   document.getElementById("reviewSizeRow").style.display === "block" ||
                   document.getElementById("reviewColorRow").style.display === "block";
    document.getElementById("reviewOptionsBox").style.display = anyRow ? "block" : "none";
}

// reviewDetailsText: the text that is saved under the reviewer's name (color / size or type).
function reviewDetailsText() {
    let text = "";
    const hasSizes = reviewProduct.variants.length > 1;
    if (reviewColor !== "" && hasSizes) {
        text = reviewColor + " / " + reviewVariant;
    } else if (reviewColor !== "") {
        text = reviewColor;
    } else if (hasSizes) {
        text = reviewVariant;
    }
    return text;
}

// openReviews: opens the reviews of the product whose button was pressed.
function openReviews(button) {
    reviewProduct = getProductById(Number(button.getAttribute("data-id")));
    document.getElementById("reviewCat").textContent = getCategoryName(reviewProduct.category);
    document.getElementById("reviewName").textContent = reviewProduct.name;
    document.getElementById("reviewImg").setAttribute("src", reviewProduct.img);
    document.getElementById("reviewImg").setAttribute("alt", altFor(reviewProduct.img, reviewProduct.name));
    buildReviewOptions();
    showReviewFormOrLogin();
    showReviews();
    document.getElementById("reviewCatalog").style.display = "none";
    document.getElementById("reviewDetail").style.display = "block";
    scrollToTop();
}

// applyReviewView: applies the category filter and the sort.
// Sorting uses an insertion sort (items moved with a while loop).
function applyReviewView() {
    const chosen = reviewCategory.value;
    const sortBy = document.getElementById("reviewSort").value;
    const sections = document.querySelectorAll(".review-section");
    const sortedBox = document.getElementById("reviewSorted");

    if (sortBy === "default") {
        sortedBox.style.display = "none";
        sections.forEach(function (section) {
            if (chosen === "all" || section.getAttribute("data-category") === chosen) {
                section.style.display = "";
            } else {
                section.style.display = "none";
            }
        });
        return;
    }

    sections.forEach(function (section) {
        section.style.display = "none";
    });

    let items = [];
    for (let product of products) {
        if (chosen === "all" || product.category === chosen) {
            const info = ratingOf(product.id);
            items.push({ id: product.id, count: info.count, sum: info.sum });
        }
    }

    for (let i = 1; i < items.length; i++) {
        const current = items[i];
        let j = i - 1;
        while (j >= 0 && isBetter(current, items[j], sortBy)) {
            items[j + 1] = items[j];
            j = j - 1;
        }
        items[j + 1] = current;
    }

    let html = "";
    for (let item of items) {
        const button = document.querySelector('.review-section .review-btn[data-id="' + item.id + '"]');
        const column = button.parentElement.parentElement;
        html = html + '<div class="product-item">' + column.innerHTML + "</div>";
    }
    document.getElementById("sortedGrid").innerHTML = html;
    if (sortBy === "most") {
        document.getElementById("sortedTitle").textContent = "Most reviewed";
    } else {
        document.getElementById("sortedTitle").textContent = "Highest rated";
    }
    sortedBox.style.display = "block";

    const copiedButtons = document.querySelectorAll("#sortedGrid .review-btn");
    for (let button of copiedButtons) {
        button.addEventListener("click", function () {
            openReviews(button);
        });
    }
}

if (reviewCategory !== null) {

    let options = '<option value="all">All categories</option>';
    for (let category of categories) {
        options = options + `<option value="${category.id}">${category.name}</option>`;
    }
    reviewCategory.innerHTML = options;

    fillRatingTags();

    function changeReviewView() {
        applyReviewView();
        document.getElementById("reviewDetail").style.display = "none";
        document.getElementById("reviewCatalog").style.display = "block";
    }
    reviewCategory.addEventListener("change", changeReviewView);
    document.getElementById("reviewSort").addEventListener("change", changeReviewView);

    const reviewButtons = document.querySelectorAll(".review-section .review-btn");
    for (let button of reviewButtons) {
        button.addEventListener("click", function () {
            openReviews(button);
        });
    }

    document.getElementById("backToReviews").addEventListener("click", function () {
        document.getElementById("reviewDetail").style.display = "none";
        document.getElementById("reviewCatalog").style.display = "block";
    });

    // ADDED: shows a small preview of the chosen photo. URL.createObjectURL makes a temporary address for the chosen file.
    document.getElementById("reviewPhoto").addEventListener("change", function () {
        const preview = document.getElementById("reviewPhotoPreview");
        const files = this.files;
        if (files.length === 0) {
            preview.style.display = "none";
            this.classList.remove("is-invalid");
        } else if (/\.(jpe?g|png)$/i.test(files[0].name) && files[0].size <= 5 * 1024 * 1024) {
            preview.setAttribute("src", URL.createObjectURL(files[0]));
            preview.style.display = "block";
            this.classList.remove("is-invalid");
        } else {
            preview.style.display = "none";
            this.classList.add("is-invalid");
        }
    });

    document.getElementById("reviewForm").addEventListener("submit", function (event) {
        event.preventDefault();
        if (reviewUser() === null) {
            showReviewFormOrLogin();
            return;
        }
        const name = document.getElementById("reviewerName").value.trim();
        const text = document.getElementById("reviewText").value.trim();
        const rating = Number(getCheckedValue("rating"));
        const feedback = document.getElementById("reviewFeedback");
        const errors = [];

        const nameOk = /^[A-Za-zÑñ .'*-]+$/.test(name);
        const textOk = text.length <= 300;

        if (name === "") {
            errors.push("Please type your name.");
        } else if (!nameOk) {
            errors.push("Name can only have letters and spaces.");
        }
        if (rating === 0) {
            errors.push("Please choose a star rating.");
        }

        if (text.length > 300) {
            errors.push("Your review must be 300 characters or less.");
        }
        const photoInput = document.getElementById("reviewPhoto");
        const photoFile = photoInput.files.length > 0 ? photoInput.files[0] : null;
        if (photoFile !== null && !(/\.(jpe?g|png)$/i.test(photoFile.name) && photoFile.size <= 5 * 1024 * 1024)) {
            errors.push("Please choose a JPG or PNG photo that is 5 MB or smaller.");
            photoInput.classList.add("is-invalid");
        } else {
            photoInput.classList.remove("is-invalid");
        }
        if (document.getElementById("reviewGroupRow").style.display === "block" && reviewGroup === "") {
            errors.push("Please choose the " + document.getElementById("reviewGroupName").textContent.toLowerCase() + " you ordered.");
        } else if (document.getElementById("reviewSizeRow").style.display === "block" && reviewVariant === "") {
            errors.push("Please choose the " + document.getElementById("reviewSizeName").textContent.toLowerCase() + " you ordered.");
        } else if (document.getElementById("reviewColorRow").style.display === "block" && reviewColor === "") {
            errors.push("Please choose the color you ordered.");
        }

        showFieldState(document.getElementById("reviewerName"), nameOk);
        if (text === "") {
            clearFieldState(document.getElementById("reviewText"));
        } else {
            showFieldState(document.getElementById("reviewText"), textOk);
        }
        const ratingRadios = document.querySelectorAll('input[name="rating"]');
        ratingRadios.forEach(function (radio) {
            radio.classList.toggle("is-invalid", rating === 0);
        });

        if (errors.length > 0) {
            feedback.textContent = errors.join("\n");
            feedback.className = "feedback alert alert-danger";
            return;
        }

        const newReview = { productId: reviewProduct.id, name: name, rating: rating,
                            details: reviewDetailsText(), text: text };
        if (photoFile !== null) {
            newReview.photo = URL.createObjectURL(photoFile);
        }
        sampleReviews.push(newReview);
        feedback.textContent = "Thank you! Your review was added.";
        feedback.className = "feedback alert alert-success";
        document.getElementById("reviewerName").value = "";
        document.getElementById("reviewText").value = "";
        photoInput.value = "";
        document.getElementById("reviewPhotoPreview").style.display = "none";
        clearFieldState(document.getElementById("reviewerName"));
        clearFieldState(document.getElementById("reviewText"));
        ratingRadios.forEach(function (radio) {
            radio.checked = false;
        });
        buildReviewOptions();
        showReviewFormOrLogin();
        showReviews();
        fillRatingTags();
        applyReviewView();
    });
}

// SECTION 7: CONTACT PAGE (form checks with Regular Expressions)
const contactForm = document.getElementById("contactForm");

if (contactForm !== null) {
    contactForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const firstName = document.getElementById("firstName").value.trim();
        const lastName = document.getElementById("lastName").value.trim();
        const email = document.getElementById("contactEmail").value.trim();
        const message = document.getElementById("message").value.trim();
        const feedback = document.getElementById("contactFeedback");
        const lettersOnly = /^[A-Za-zÑñ .'-]+$/;
        const errors = [];

        const firstOk = lettersOnly.test(firstName);
        const lastOk = lettersOnly.test(lastName);
        const emailText = emailProblem(email);
        const emailOk = emailText === "";
        const messageOk = message.length >= 10;

        if (!firstOk) {
            errors.push("First name is required (letters only).");
        }
        if (!lastOk) {
            errors.push("Last name is required (letters only).");
        }
        if (!emailOk) {
            errors.push(emailText);
        }
        if (!messageOk) {
            errors.push("Your message must be at least 10 characters.");
        }

        showFieldState(document.getElementById("firstName"), firstOk);
        showFieldState(document.getElementById("lastName"), lastOk);
        showFieldState(document.getElementById("contactEmail"), emailOk);
        showFieldState(document.getElementById("message"), messageOk);

        if (errors.length > 0) {
            feedback.textContent = errors.join("\n");
            feedback.className = "feedback alert alert-danger";
            return;
        }

        feedback.className = "feedback";

        const contactBoxes = ["firstName", "lastName", "contactEmail", "message"];
        for (let boxId of contactBoxes) {
            document.getElementById(boxId).value = "";
            clearFieldState(document.getElementById(boxId));
        }
        showPopup("Message Submitted Successfully!",
            "Thank you, " + firstName + "! We will reply to " + email + " soon.",
            '<button class="btn popup-close">OK</button>');
    });
}

// SECTION 8: FAQs PAGE (open and close the answers)
const faqQuestions = document.querySelectorAll(".faq-question");

faqQuestions.forEach(function (question) {
    question.addEventListener("click", function () {
        const answer = question.nextElementSibling;
        const sign = question.lastElementChild;

        if (answer.style.display === "block") {
            answer.style.display = "none";
            sign.textContent = "+";
        } else {
            answer.style.display = "block";
            sign.textContent = "−";
        }
    });
});

// ADDED: FAQ category tabs. Clicking a tab shows only that group of questions; "All" shows every group.
// Lesson: DOM selection with querySelectorAll, forEach, addEventListener, classList, style.display
const faqTabs = document.querySelectorAll(".faq-tab");
const faqGroups = document.querySelectorAll(".faq-group");

faqTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
        const chosen = tab.dataset.cat;

        faqTabs.forEach(function (other) {
            other.classList.remove("active");
        });
        tab.classList.add("active");

        faqGroups.forEach(function (group) {
            if (chosen === "all" || group.dataset.cat === chosen) {
                group.style.display = "block";
            } else {
                group.style.display = "none";
            }
        });
    });
});

// SECTION 9: EXTRA FEATURES (My Orders link, filter and sort, home carousel, amount boxes)

// showOrdersLinks: the My Orders links only show when a customer is logged in.
function showOrdersLinks() {
    let loggedIn = false;
    try {
        loggedIn = sessionStorage.getItem("kcbUser") !== null;
    } catch (error) {
        loggedIn = false;
    }
    const ordersLinks = document.querySelectorAll(".orders-only");
    ordersLinks.forEach(function (link) {
        if (loggedIn) {
            link.classList.add("show");
        } else {
            link.classList.remove("show");
        }
    });

    const loginNeeded = document.getElementById("loginNeeded");
    const ordersLayout = document.querySelector(".orders-layout");
    if (loginNeeded !== null && ordersLayout !== null) {
        if (loggedIn) {
            loginNeeded.classList.remove("show");
            ordersLayout.style.display = "";
        } else {
            loginNeeded.classList.add("show");
            ordersLayout.style.display = "none";
        }
    }
}
showOrdersLinks();

// Filter and sort on the Products page
const methodFilter = document.getElementById("methodFilter");
const productGrids = document.querySelectorAll("#catalogView .product-grid");
const originalOrder = [];

productGrids.forEach(function (grid) {
    const items = [];
    for (let item of grid.children) {
        items.push(item);
    }
    originalOrder.push(items);
});

// itemProduct: the product of one card (found with the id of its View button).
function itemProduct(item) {
    const button = item.querySelector(".view-btn");
    return getProductById(Number(button.getAttribute("data-id")));
}

// showProductList: applies the filter to every grid.
function showProductList() {
    const wanted = methodFilter.value;

    for (let g = 0; g < productGrids.length; g++) {
        const grid = productGrids[g];
        const items = originalOrder[g];

        for (let item of items) {
            grid.appendChild(item);
            const method = itemProduct(item).method;
            let show = false;
            if (wanted === "all" || method === wanted) {
                show = true;
            } else if ((wanted === "engrave" || wanted === "print") && method === "both") {
                show = true;
            }
            item.style.display = show ? "" : "none";
            // CHANGED: no color highlight. Instead, while a filter is on, each product shows a plain line of text:
            // "Engrave", "Print" or "Engrave or Print". Lesson: DOM (createElement, textContent, remove)
            const oldText = item.querySelector(".method-text");
            if (oldText !== null) {
                oldText.remove();
            }
            if (show) {
                const methodText = document.createElement("p");
                methodText.className = "method-text";
                if (method === "both") {
                    const engraveWord = document.createElement("span");
                    engraveWord.textContent = "Engrave";
                    engraveWord.className = "method-engrave";
                    const orWord = document.createElement("span");
                    orWord.textContent = " or ";
                    orWord.className = "method-or";
                    const printWord = document.createElement("span");
                    printWord.textContent = "Print";
                    printWord.className = "method-print";
                    methodText.appendChild(engraveWord);
                    methodText.appendChild(orWord);
                    methodText.appendChild(printWord);
                } else if (method === "engrave") {
                    methodText.textContent = "Engrave";
                    methodText.classList.add("method-engrave");
                } else {
                    methodText.textContent = "Print";
                    methodText.classList.add("method-print");
                }
                item.querySelector("h3").insertAdjacentElement("afterend", methodText);
            }
        }
    }

    let anyShown = false;
    const sections = document.querySelectorAll("#catalogView .category-section");
    sections.forEach(function (section) {
        let shown = 0;
        const sectionItems = section.querySelectorAll(".product-item");
        sectionItems.forEach(function (item) {
            if (item.style.display !== "none") {
                shown++;
            }
        });
        if (shown === 0) {
            section.style.display = "none";
        } else {
            section.style.display = "";
            anyShown = true;
        }
    });
    document.getElementById("noMatch").style.display = anyShown ? "none" : "block";
}

if (methodFilter !== null) {
    methodFilter.addEventListener("change", showProductList);
    showProductList();
}

// setupCarousel: makes a picture carousel inside one box (changes by itself every 4 seconds).
// The box needs an <img class="carousel-img">. (CHANGED: the dots under the pictures were removed at the owner's request, so the dot code was deleted; the picture caption text was removed earlier and the code below still skips it when there is no <p class="carousel-caption">.)
function setupCarousel(box, slides) {
    const image = box.querySelector(".carousel-img");
    const caption = box.querySelector(".carousel-caption");
    let slideIndex = 0;
    let paused = false;

    // showSlide: shows one slide.
    function showSlide(index) {
        slideIndex = index;
        image.src = slides[index].src;
        image.alt = altFor(slides[index].src, slides[index].text);
        if (caption !== null) {
            caption.textContent = slides[index].text;
        }
    }

    box.addEventListener("mouseenter", function () {
        paused = true;
    });
    box.addEventListener("mouseleave", function () {
        paused = false;
    });
    setInterval(function () {
        if (!paused) {
            showSlide(slideIndex === slides.length - 1 ? 0 : slideIndex + 1);
        }
    }, 4000);

    showSlide(0);
}

const homeCarousel = document.getElementById("homeCarousel");
if (homeCarousel !== null) {
    setupCarousel(homeCarousel, [
        { src: "images/wooden-keychain-2.jpg", text: "Wooden keychains engraved with names" },
        { src: "images/mug-4.jpg", text: "Mugs printed with your photos and greetings" },
        { src: "images/tote-bag-2.jpg", text: "Tote bags printed with your logo" },
        { src: "images/stainless-tumbler-display-1.jpg", text: "Hot and cold stainless tumblers" },
        { src: "images/wooden-clock-1.jpg", text: "Wooden clocks engraved with a name or photo" },
        { src: "images/bamboo-tumbler-1.jpg", text: "Bamboo tumblers, laser-engraved" }
    ]);
}

const contactCarousel = document.getElementById("contactCarousel");
if (contactCarousel !== null) {
    setupCarousel(contactCarousel, [
        { src: "images/tote-bag-2.jpg", text: "Navy tote bags printed with a company logo" },
        { src: "images/mug-4.jpg", text: "Mugs printed with greetings" },
        { src: "images/wooden-keychain-2.jpg", text: "Wooden keychains engraved with names" },
        { src: "images/personalized-bag-1.jpg", text: "Personalized bags" },
        { src: "images/pvc-bag-tag-1.jpg", text: "PVC bag tags" }
    ]);
}

const bizCarousel = document.getElementById("bizCarousel");
if (bizCarousel !== null) {
    setupCarousel(bizCarousel, [
        { src: "images/wooden-keychain-2.jpg", text: "Wooden keychains laser-engraved with names" },
        { src: "images/wooden-keychain-1.jpg", text: "Wooden keychains" },
        { src: "images/bamboo-tumbler-2.jpg", text: "Laser-engraved bamboo tumblers" },
        { src: "images/wooden-hairbrush-1.jpg", text: "Wooden hairbrushes engraved with a name" },
        { src: "images/tote-bag-3.jpg", text: "Tote bags printed with your design" }
    ]);
}

const whyCarousel = document.getElementById("whyCarousel");
if (whyCarousel !== null) {
    setupCarousel(whyCarousel, [
        { src: "images/mug-4.jpg", text: "Mugs printed with company logos and greetings" },
        { src: "images/chopping-board-1.jpg", text: "Chopping boards engraved with a name" },
        { src: "images/business-notebook-1.jpg", text: "Personalized notebooks" },
        { src: "images/pencil-case.jpg", text: "Pencil cases printed with a name" },
        { src: "images/badges-pins-1.jpg", text: "Printed badges and pins" }
    ]);
}

// The mouse wheel must not change the number in an amount box.
document.addEventListener("wheel", function () {
    const active = document.activeElement;
    if (active !== null && active.type === "number") {
        active.blur();
    }
});
