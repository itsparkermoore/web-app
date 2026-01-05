const defaultItems = [
  { name: "Discovery + Workshop", qty: 1, rate: 1200 },
  { name: "Visual Identity System", qty: 1, rate: 2400 },
  { name: "Responsive Web Build", qty: 1, rate: 3200 },
];

const state = {
  items: structuredClone(defaultItems),
};

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const dom = {
  clientName: document.getElementById("clientName"),
  clientEmail: document.getElementById("clientEmail"),
  projectTitle: document.getElementById("projectTitle"),
  proposalDate: document.getElementById("proposalDate"),
  summary: document.getElementById("summary"),
  terms: document.getElementById("terms"),
  itemsContainer: document.getElementById("itemsContainer"),
  addItem: document.getElementById("addItem"),
  taxRate: document.getElementById("taxRate"),
  discountRate: document.getElementById("discountRate"),
  depositRate: document.getElementById("depositRate"),
  previewProject: document.getElementById("previewProject"),
  previewDate: document.getElementById("previewDate"),
  previewClient: document.getElementById("previewClient"),
  previewEmail: document.getElementById("previewEmail"),
  previewSummary: document.getElementById("previewSummary"),
  previewItems: document.getElementById("previewItems"),
  previewSubtotal: document.getElementById("previewSubtotal"),
  previewDiscount: document.getElementById("previewDiscount"),
  previewTax: document.getElementById("previewTax"),
  previewTotal: document.getElementById("previewTotal"),
  previewDeposit: document.getElementById("previewDeposit"),
  previewTerms: document.getElementById("previewTerms"),
  downloadPdf: document.getElementById("downloadPdf"),
  resetAll: document.getElementById("resetAll"),
  preview: document.getElementById("preview"),
};

const today = new Date().toISOString().slice(0, 10);
dom.proposalDate.value = today;

function formatMoney(value) {
  return formatter.format(Number(value) || 0);
}

function createItemRow(item, index) {
  const row = document.createElement("div");
  row.className = "item";
  row.innerHTML = `
    <input type="text" value="${item.name}" placeholder="Deliverable" data-field="name" />
    <input type="number" min="0" step="1" value="${item.qty}" data-field="qty" />
    <input type="number" min="0" step="0.01" value="${item.rate}" data-field="rate" />
    <button class="remove-item" type="button" data-index="${index}">Remove</button>
  `;
  return row;
}

function renderItems() {
  dom.itemsContainer.innerHTML = "";
  state.items.forEach((item, index) => {
    dom.itemsContainer.appendChild(createItemRow(item, index));
  });
}

function renderPreviewItems() {
  dom.previewItems.innerHTML = "";
  if (state.items.length === 0) {
    const row = document.createElement("div");
    row.className = "preview__item";
    row.innerHTML = `
      <span>Add line items to see totals update.</span>
      <span>-</span>
      <span>${formatMoney(0)}</span>
      <strong>${formatMoney(0)}</strong>
    `;
    dom.previewItems.appendChild(row);
    return;
  }
  state.items.forEach((item) => {
    const total = (Number(item.qty) || 0) * (Number(item.rate) || 0);
    const row = document.createElement("div");
    row.className = "preview__item";
    row.innerHTML = `
      <span>${item.name || "New deliverable"}</span>
      <span>${item.qty || 0}</span>
      <span>${formatMoney(item.rate)}</span>
      <strong>${formatMoney(total)}</strong>
    `;
    dom.previewItems.appendChild(row);
  });
}

function calculateTotals() {
  const subtotal = state.items.reduce((sum, item) => {
    const qty = Number(item.qty) || 0;
    const rate = Number(item.rate) || 0;
    return sum + qty * rate;
  }, 0);
  const discountRate = Number(dom.discountRate.value) || 0;
  const taxRate = Number(dom.taxRate.value) || 0;
  const depositRate = Number(dom.depositRate.value) || 0;
  const discount = subtotal * (discountRate / 100);
  const taxed = (subtotal - discount) * (taxRate / 100);
  const total = subtotal - discount + taxed;
  const deposit = total * (depositRate / 100);

  dom.previewSubtotal.textContent = formatMoney(subtotal);
  dom.previewDiscount.textContent = `-${formatMoney(discount)}`;
  dom.previewTax.textContent = formatMoney(taxed);
  dom.previewTotal.textContent = formatMoney(total);
  dom.previewDeposit.textContent = formatMoney(deposit);
}

function updatePreview() {
  dom.previewProject.textContent = dom.projectTitle.value || "Project Proposal";
  const dateValue = dom.proposalDate.value ? dom.proposalDate.value : "--";
  dom.previewDate.textContent = `Prepared: ${dateValue}`;
  dom.previewClient.textContent = dom.clientName.value || "Client Name";
  dom.previewEmail.textContent = dom.clientEmail.value || "client@email.com";
  dom.previewSummary.textContent =
    dom.summary.value ||
    "Summarize goals, outcomes, and the main value delivered.";
  dom.previewTerms.textContent =
    dom.terms.value || "Payment terms, delivery timeline, or legal notes.";
  renderPreviewItems();
  calculateTotals();
}

function addItem() {
  state.items.push({ name: "", qty: 1, rate: 0 });
  renderItems();
  updatePreview();
}

function handleItemInput(event) {
  if (event.target.matches("input[data-field]")) {
    const row = event.target.closest(".item");
    const index = Array.from(dom.itemsContainer.children).indexOf(row);
    state.items[index][event.target.dataset.field] = event.target.value;
    updatePreview();
  }
}

function handleRemoveItem(event) {
  if (event.target.matches(".remove-item")) {
    const index = Number(event.target.dataset.index);
    state.items.splice(index, 1);
    renderItems();
    updatePreview();
  }
}

function resetAll() {
  dom.clientName.value = "";
  dom.clientEmail.value = "";
  dom.projectTitle.value = "";
  dom.summary.value = "";
  dom.terms.value = "";
  dom.taxRate.value = 8;
  dom.discountRate.value = 0;
  dom.depositRate.value = 40;
  dom.proposalDate.value = today;
  state.items = structuredClone(defaultItems);
  renderItems();
  updatePreview();
}

async function downloadPdf() {
  dom.downloadPdf.disabled = true;
  dom.downloadPdf.textContent = "Preparing PDF...";
  await new Promise((resolve) => setTimeout(resolve, 100));

  const canvas = await html2canvas(dom.preview, { scale: 2 });
  const imgData = canvas.toDataURL("image/png");
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF("p", "pt", "a4");
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgProps = pdf.getImageProperties(imgData);
  const imgWidth = pageWidth;
  const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
  const yOffset = Math.max((pageHeight - imgHeight) / 2, 20);
  pdf.addImage(imgData, "PNG", 0, yOffset, imgWidth, imgHeight);
  pdf.save("proposal.pdf");

  dom.downloadPdf.disabled = false;
  dom.downloadPdf.textContent = "Download PDF";
}

dom.itemsContainer.addEventListener("input", handleItemInput);
dom.itemsContainer.addEventListener("click", handleRemoveItem);
dom.addItem.addEventListener("click", addItem);
dom.taxRate.addEventListener("input", updatePreview);
dom.discountRate.addEventListener("input", updatePreview);
dom.depositRate.addEventListener("input", updatePreview);
dom.clientName.addEventListener("input", updatePreview);
dom.clientEmail.addEventListener("input", updatePreview);
dom.projectTitle.addEventListener("input", updatePreview);
dom.proposalDate.addEventListener("input", updatePreview);
dom.summary.addEventListener("input", updatePreview);
dom.terms.addEventListener("input", updatePreview);
dom.downloadPdf.addEventListener("click", downloadPdf);
dom.resetAll.addEventListener("click", resetAll);

renderItems();
updatePreview();
