

document.addEventListener("DOMContentLoaded", () => {
  



  const searchInput = document.getElementById("req-search");
  const statusSelect = document.getElementById("req-status");
  const categorySelect = document.getElementById("req-category");
  const sortSelect = document.getElementById("req-sort");
  const rows = Array.from(document.querySelectorAll(".req-row"));
  const noResults = document.getElementById("no-results");
  const tbody = document.getElementById("req-tbody");

  function filterRows() {
    const query = searchInput.value.toLowerCase().trim();
    const status = statusSelect.value;
    const category = categorySelect.value;
    let visible = 0;

    rows.forEach((row) => {
      const service = (row.dataset.service || "").toLowerCase();
      const rowSts = row.dataset.status || "";
      const rowCat = row.dataset.category || "";

      const matchesSearch = !query || service.includes(query);
      const matchesStatus = status === "all" || rowSts === status;
      const matchesCategory = category === "all" || rowCat === category;

      const show = matchesSearch && matchesStatus && matchesCategory;
      row.dataset.filterVisible = show ? "true" : "false";
      row.style.display = show ? "" : "none";
      if (show) visible++;
    });

    noResults.style.display = rows.length > 0 && visible === 0 ? "block" : "none";
  }

  function sortRows() {
    const order = sortSelect.value;

    const getDate = (row) => {
      const cell = row.querySelectorAll("td")[2];
      return cell ? new Date(cell.textContent.trim()) : new Date(0);
    };

    const sorted = [...rows].sort((a, b) => {
      const da = getDate(a),
        db = getDate(b);
      return order === "oldest" ? da - db : db - da;
    });

    sorted.forEach((row) => tbody.appendChild(row));
    filterAndPage();
  }

  searchInput.addEventListener("input", filterRows);
  statusSelect.addEventListener("change", filterRows);
  categorySelect.addEventListener("change", filterRows);
  sortSelect.addEventListener("change", sortRows);

  



  const modalOverlay = document.getElementById("modal-overlay");
  const modalClose = document.getElementById("modal-close");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalFooter = document.getElementById("modal-footer");

  const modalTitle = document.getElementById("modal-title");
  const modalIcon = document.getElementById("modal-svc-icon");
  const stripStatus = document.getElementById("strip-status");
  const stripSubmitted = document.getElementById("strip-submitted");
  const stripUpdated = document.getElementById("strip-updated");
  const stripDocs = document.getElementById("strip-docs");

  
  const detailFullName = document.getElementById("detail-full-name");
  const detailContact = document.getElementById("detail-contact");
  const detailEmail = document.getElementById("detail-email");
  const detailAddress = document.getElementById("detail-address");
  const detailPurpose = document.getElementById("detail-purpose");
  const detailDocsList = document.getElementById("detail-documents-list");

  
  const reqTimeline = document.getElementById("req-timeline");
  const skBlock = document.getElementById("sk-response-block");
  const noRespBlock = document.getElementById("no-response-block");
  const skNotesThread = document.getElementById("sk-notes-thread");

  
  const actionRequiredBanner = document.getElementById(
    "action-required-banner"
  );

  
  const fulfillmentBlock = document.getElementById("fulfillment-block");
  const fulfillmentFileWrap = document.getElementById("fulfillment-file-wrap");

  
  const submissionReadView = document.getElementById("submission-read-view");
  const submissionEditView = document.getElementById("submission-edit-view");
  const editFullName = document.getElementById("edit-full-name");
  const editContact = document.getElementById("edit-contact");
  const editEmail = document.getElementById("edit-email");
  const editAddress = document.getElementById("edit-address");
  const editPurpose = document.getElementById("edit-purpose");
  const existingDocsList = document.getElementById("existing-docs-list");
  const editFileInput = document.getElementById("edit-docs-input");
  const editFileBrowseBtn = document.getElementById("edit-file-browse-btn");
  const editFileList = document.getElementById("edit-file-list");
  const editFileDropZone = document.getElementById("edit-file-drop-zone");

  
  const resubmitConfirmOverlay = document.getElementById(
    "resubmit-confirm-overlay"
  );
  const resubmitCancelBtn = document.getElementById("resubmit-cancel-btn");
  const resubmitConfirmBtn = document.getElementById("resubmit-confirm-btn");

  
  const toast = document.getElementById("req-toast");

  
  let currentRow = null;
  let isEditMode = false;
  let newFiles = []; 
  let removedDocIds = []; 

  



  const ICON_PATHS = {
    heart:
      "M21 8.25C21 5.76472 18.9013 3.75 16.3125 3.75C14.3769 3.75 12.7153 4.87628 12 6.48342C11.2847 4.87628 9.62312 3.75 7.6875 3.75C5.09867 3.75 3 5.76472 3 8.25C3 15.4706 12 20.25 12 20.25C12 20.25 21 15.4706 21 8.25Z",
    "face-smile":
      "M15.182 15.182C13.4246 16.9393 10.5754 16.9393 8.81802 15.182M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12ZM9.75 9.75C9.75 10.1642 9.58211 10.5 9.375 10.5C9.16789 10.5 9 10.1642 9 9.75C9 9.33579 9.16789 9 9.375 9C9.58211 9 9.75 9.33579 9.75 9.75ZM9.375 9.75H9.3825V9.765H9.375V9.75ZM15 9.75C15 10.1642 14.8321 10.5 14.625 10.5C14.4179 10.5 14.25 10.1642 14.25 9.75C14.25 9.33579 14.4179 9 14.625 9C14.8321 9 15 9.33579 15 9.75ZM14.625 9.75H14.6325V9.765H14.625V9.75Z",
    "book-open":
      "M12 6.04168C10.4077 4.61656 8.30506 3.75 6 3.75C4.94809 3.75 3.93834 3.93046 3 4.26212V18.5121C3.93834 18.1805 4.94809 18 6 18C8.30506 18 10.4077 18.8666 12 20.2917M12 6.04168C13.5923 4.61656 15.6949 3.75 18 3.75C19.0519 3.75 20.0617 3.93046 21 4.26212V18.5121C20.0617 18.1805 19.0519 18 18 18C15.6949 18 13.5923 18.8666 12 20.2917M12 6.04168V20.2917",
    "academic-cap":
      "M4.25933 10.1466C3.98688 12.2307 3.82139 14.3483 3.76853 16.494C6.66451 17.703 9.41893 19.1835 12 20.9036C14.5811 19.1835 17.3355 17.703 20.2315 16.494C20.1786 14.3484 20.0131 12.2307 19.7407 10.1467M4.25933 10.1466C3.38362 9.8523 2.49729 9.58107 1.60107 9.3337C4.84646 7.05887 8.32741 5.0972 12 3.49255C15.6727 5.0972 19.1536 7.05888 22.399 9.33371C21.5028 9.58109 20.6164 9.85233 19.7407 10.1467M4.25933 10.1466C6.94656 11.0499 9.5338 12.1709 12.0001 13.4886C14.4663 12.1709 17.0535 11.0499 19.7407 10.1467M6.75 15C7.16421 15 7.5 14.6642 7.5 14.25C7.5 13.8358 7.16421 13.5 6.75 13.5C6.33579 13.5 6 13.8358 6 14.25C6 14.6642 6.33579 15 6.75 15ZM6.75 15V11.3245C8.44147 10.2735 10.1936 9.31094 12 8.44329M4.99264 19.9926C6.16421 18.8211 6.75 17.2855 6.75 15.75V14.25",
    briefcase:
      "M20.25 14.1499V18.4C20.25 19.4944 19.4631 20.4359 18.3782 20.58C16.2915 20.857 14.1624 21 12 21C9.83757 21 7.70854 20.857 5.62185 20.58C4.5369 20.4359 3.75 19.4944 3.75 18.4V14.1499M20.25 14.1499C20.7219 13.7476 21 13.1389 21 12.4889V8.70569C21 7.62475 20.2321 6.69082 19.1631 6.53086C18.0377 6.36247 16.8995 6.23315 15.75 6.14432M20.25 14.1499C20.0564 14.315 19.8302 14.4453 19.5771 14.5294C17.1953 15.3212 14.6477 15.75 12 15.75C9.35229 15.75 6.80469 15.3212 4.42289 14.5294C4.16984 14.4452 3.94361 14.3149 3.75 14.1499M3.75 14.1499C3.27808 13.7476 3 13.1389 3 12.4889V8.70569C3 7.62475 3.7679 6.69082 4.83694 6.53086C5.96233 6.36247 7.10049 6.23315 8.25 6.14432M15.75 6.14432V5.25C15.75 4.00736 14.7426 3 13.5 3H10.5C9.25736 3 8.25 4.00736 8.25 5.25V6.14432M15.75 6.14432C14.5126 6.0487 13.262 6 12 6C10.738 6 9.48744 6.0487 8.25 6.14432M12 12.75H12.0075V12.7575H12V12.75Z",
    "wrench-screwdriver":
      "M11.4194 15.1694L17.25 21C18.2855 22.0355 19.9645 22.0355 21 21C22.0355 19.9645 22.0355 18.2855 21 17.25L15.1233 11.3733M11.4194 15.1694L13.9155 12.1383C14.2315 11.7546 14.6542 11.5132 15.1233 11.3733M11.4194 15.1694L6.76432 20.8219C6.28037 21.4096 5.55897 21.75 4.79768 21.75C3.39064 21.75 2.25 20.6094 2.25 19.2023C2.25 18.441 2.59044 17.7196 3.1781 17.2357L10.0146 11.6056M15.1233 11.3733C15.6727 11.2094 16.2858 11.1848 16.8659 11.2338C16.9925 11.2445 17.1206 11.25 17.25 11.25C19.7353 11.25 21.75 9.23528 21.75 6.75C21.75 6.08973 21.6078 5.46268 21.3523 4.89779L18.0762 8.17397C16.9605 7.91785 16.0823 7.03963 15.8262 5.92397L19.1024 2.64774C18.5375 2.39223 17.9103 2.25 17.25 2.25C14.7647 2.25 12.75 4.26472 12.75 6.75C12.75 6.87938 12.7555 7.00749 12.7662 7.13411C12.8571 8.20956 12.6948 9.39841 11.8617 10.0845L11.7596 10.1686M10.0146 11.6056L5.90901 7.5H4.5L2.25 3.75L3.75 2.25L7.5 4.5V5.90901L11.7596 10.1686M10.0146 11.6056L11.7596 10.1686M18.375 18.375L15.75 15.75M4.86723 19.125H4.87473V19.1325H4.86723V19.125Z",
    scale:
      "M12 3V20.25M12 20.25C10.528 20.25 9.1179 20.515 7.81483 21M12 20.25C13.472 20.25 14.8821 20.515 16.1852 21M18.75 4.97089C16.5446 4.66051 14.291 4.5 12 4.5C9.70897 4.5 7.45542 4.66051 5.25 4.97089M18.75 4.97089C19.7604 5.1131 20.7608 5.28677 21.75 5.49087M18.75 4.97089L21.3704 15.6961C21.4922 16.1948 21.2642 16.7237 20.7811 16.8975C20.1468 17.1257 19.4629 17.25 18.75 17.25C18.0371 17.25 17.3532 17.1257 16.7189 16.8975C16.2358 16.7237 16.0078 16.1948 16.1296 15.6961L18.75 4.97089ZM2.25 5.49087C3.23922 5.28677 4.23956 5.1131 5.25 4.97089M5.25 4.97089L7.87036 15.6961C7.9922 16.1948 7.76419 16.7237 7.28114 16.8975C6.6468 17.1257 5.96292 17.25 5.25 17.25C4.53708 17.25 3.8532 17.1257 3.21886 16.8975C2.73581 16.7237 2.5078 16.1948 2.62964 15.6961L5.25 4.97089Z",
    "hand-raised":
      "M10.05 4.575C10.05 3.70515 9.34486 3 8.47501 3C7.60516 3 6.90001 3.70515 6.90001 4.575L6.9 7.575M10.05 4.575L10.05 3.075C10.05 2.20515 10.7552 1.5 11.625 1.5C12.4949 1.5 13.2 2.20515 13.2 3.075L13.2 4.575M10.05 4.575L10.125 10.5M13.2 11.25V4.575M13.2 4.575C13.2 3.70515 13.9052 3 14.775 3C15.6449 3 16.35 3.70515 16.35 4.575V15M6.9 7.575C6.9 6.70515 6.19485 6 5.325 6C4.45515 6 3.75 6.70515 3.75 7.575V15.75C3.75 19.4779 6.77208 22.5 10.5 22.5H12.5179C13.9103 22.5 15.2456 21.9469 16.2302 20.9623L17.9623 19.2302C18.9469 18.2456 19.5 16.9103 19.5 15.5179L19.5031 13.494C19.5046 13.3209 19.5701 13.1533 19.7007 13.0227C20.3158 12.4076 20.3158 11.4104 19.7007 10.7953C19.0857 10.1802 18.0884 10.1802 17.4733 10.7953C16.7315 11.5371 16.3578 12.5111 16.3531 13.4815M6.9 7.575V12M13.17 16.318C13.5599 15.9281 14.0035 15.6248 14.477 15.4079C15.0701 15.1362 15.71 15.0003 16.35 15M16.3519 15H16.35",
    "document-text":
      "M19.5 14.25V11.625C19.5 9.76104 17.989 8.25 16.125 8.25H14.625C14.0037 8.25 13.5 7.74632 13.5 7.125V5.625C13.5 3.76104 11.989 2.25 10.125 2.25H8.25M8.25 15H15.75M8.25 18H12M10.5 2.25H5.625C5.00368 2.25 4.5 2.75368 4.5 3.375V20.625C4.5 21.2463 5.00368 21.75 5.625 21.75H18.375C18.9963 21.75 19.5 21.2463 19.5 20.625V11.25C19.5 6.27944 15.4706 2.25 10.5 2.25Z",
    "paper-airplane":
      "M5.99972 12L3.2688 3.12451C9.88393 5.04617 16.0276 8.07601 21.4855 11.9997C16.0276 15.9235 9.884 18.9535 3.26889 20.8752L5.99972 12ZM5.99972 12L13.5 12",
    clock:
      "M12 6V12H16.5M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z",
    "magnifying-glass":
      "M21 21L15.8033 15.8033M15.8033 15.8033C17.1605 14.4461 18 12.5711 18 10.5C18 6.35786 14.6421 3 10.5 3C6.35786 3 3 6.35786 3 10.5C3 14.6421 6.35786 18 10.5 18C12.5711 18 14.4461 17.1605 15.8033 15.8033Z",
    "exclamation-triangle":
      "M11.9998 9.00006V12.7501M2.69653 16.1257C1.83114 17.6257 2.91371 19.5001 4.64544 19.5001H19.3541C21.0858 19.5001 22.1684 17.6257 21.303 16.1257L13.9487 3.37819C13.0828 1.87736 10.9167 1.87736 10.0509 3.37819L2.69653 16.1257ZM11.9998 15.7501H12.0073V15.7576H11.9998V15.7501Z",
    "check-circle":
      "M9 12.75L11.25 15L15 9.75M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z",
    "x-circle":
      "M9.75 9.75L14.25 14.25M14.25 9.75L9.75 14.25M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z",
    "no-symbol":
      "M18.364 18.364C21.8787 14.8492 21.8787 9.15076 18.364 5.63604C14.8492 2.12132 9.15076 2.12132 5.63604 5.63604M18.364 18.364C14.8492 21.8787 9.15076 21.8787 5.63604 18.364C2.12132 14.8492 2.12132 9.15076 5.63604 5.63604M18.364 18.364L5.63604 5.63604",
    "paper-clip":
      "M18.375 12.739L10.682 20.432C8.92462 22.1893 6.07538 22.1893 4.31802 20.432C2.56066 18.6746 2.56066 15.8254 4.31802 14.068L15.2573 3.12868C16.4289 1.95711 18.3283 1.95711 19.4999 3.12868C20.6715 4.30025 20.6715 6.19975 19.4999 7.37132L8.55158 18.3197M8.56066 18.3107C8.55764 18.3137 8.55462 18.3167 8.55158 18.3197M14.2498 8.37865L6.43934 16.1893C5.85355 16.7751 5.85355 17.7249 6.43934 18.3107C7.02211 18.8934 7.9651 18.8964 8.55158 18.3197",
    "chat-bubble-left-right":
      "M20.25 8.51104C21.1341 8.79549 21.75 9.6392 21.75 10.6082V14.8938C21.75 16.0304 20.9026 16.9943 19.7697 17.0867C19.4308 17.1144 19.0909 17.1386 18.75 17.1592V20.25L15.75 17.25C14.3963 17.25 13.0556 17.1948 11.7302 17.0866C11.4319 17.0623 11.1534 16.9775 10.9049 16.8451M20.25 8.51104C20.0986 8.46232 19.9393 8.43 19.7739 8.41628C18.4472 8.30616 17.1051 8.25 15.75 8.25C14.3948 8.25 13.0528 8.30616 11.7261 8.41627C10.595 8.51015 9.75 9.47323 9.75 10.6082V14.8937C9.75 15.731 10.2099 16.4746 10.9049 16.8451M20.25 8.51104V6.63731C20.25 5.01589 19.0983 3.61065 17.4903 3.40191C15.4478 3.13676 13.365 3 11.2503 3C9.13533 3 7.05233 3.13678 5.00963 3.40199C3.40173 3.61074 2.25 5.01598 2.25 6.63738V12.8626C2.25 14.484 3.40173 15.8893 5.00964 16.098C5.58661 16.1729 6.16679 16.2376 6.75 16.2918V21L10.9049 16.8451",
    "arrow-up-tray":
      "M3 16.5V18.75C3 19.9926 4.00736 21 5.25 21H18.75C19.9926 21 21 19.9926 21 18.75V16.5M7.5 7.5L12 3M12 3L16.5 7.5M12 3L12 16.5",
    photo:
      "M2.25 15.75L7.40901 10.591C8.28769 9.71231 9.71231 9.71231 10.591 10.591L15.75 15.75M14.25 14.25L15.659 12.841C16.5377 11.9623 17.9623 11.9623 18.841 12.841L21.75 15.75M3.75 19.5H20.25C21.0784 19.5 21.75 18.8284 21.75 18V6C21.75 5.17157 21.0784 4.5 20.25 4.5H3.75C2.92157 4.5 2.25 5.17157 2.25 6V18C2.25 18.8284 2.92157 19.5 3.75 19.5ZM14.25 8.25H14.2575V8.2575H14.25V8.25ZM14.625 8.25C14.625 8.45711 14.4571 8.625 14.25 8.625C14.0429 8.625 13.875 8.45711 13.875 8.25C13.875 8.04289 14.0429 7.875 14.25 7.875C14.4571 7.875 14.625 8.04289 14.625 8.25Z",
    document:
      "M19.5 14.25V11.625C19.5 9.76104 17.989 8.25 16.125 8.25H14.625C14.0037 8.25 13.5 7.74632 13.5 7.125V5.625C13.5 3.76104 11.989 2.25 10.125 2.25H8.25M10.5 2.25H5.625C5.00368 2.25 4.5 2.75368 4.5 3.375V20.625C4.5 21.2463 5.00368 21.75 5.625 21.75H18.375C18.9963 21.75 19.5 21.2463 19.5 20.625V11.25C19.5 6.27944 15.4706 2.25 10.5 2.25Z",
    "table-cells":
      "M3.375 19.5H20.625M3.375 19.5C2.75368 19.5 2.25 18.9963 2.25 18.375M3.375 19.5H10.875C11.4963 19.5 12 18.9963 12 18.375M2.25 18.375V5.625M2.25 18.375V16.875C2.25 16.2537 2.75368 15.75 3.375 15.75M21.75 18.375V5.625M21.75 18.375C21.75 18.9963 21.2463 19.5 20.625 19.5M21.75 18.375V16.875C21.75 16.2537 21.2463 15.75 20.625 15.75M20.625 19.5H13.125C12.5037 19.5 12 18.9963 12 18.375M21.75 5.625C21.75 5.00368 21.2463 4.5 20.625 4.5H3.375C2.75368 4.5 2.25 5.00368 2.25 5.625M21.75 5.625V7.125C21.75 7.74632 21.2463 8.25 20.625 8.25M2.25 5.625V7.125C2.25 7.74632 2.75368 8.25 3.375 8.25M3.375 8.25H20.625M3.375 8.25H10.875C11.4963 8.25 12 8.75368 12 9.375M3.375 8.25C2.75368 8.25 2.25 8.75368 2.25 9.375V10.875C2.25 11.4963 2.75368 12 3.375 12M20.625 8.25H13.125C12.5037 8.25 12 8.75368 12 9.375M20.625 8.25C21.2463 8.25 21.75 8.75368 21.75 9.375V10.875C21.75 11.4963 21.2463 12 20.625 12M3.375 12H10.875M3.375 12C2.75368 12 2.25 12.5037 2.25 13.125V14.625C2.25 15.2463 2.75368 15.75 3.375 15.75M12 10.875V9.375M12 10.875C12 11.4963 11.4963 12 10.875 12M12 10.875C12 11.4963 12.5037 12 13.125 12M10.875 12C11.4963 12 12 12.5037 12 13.125M13.125 12H20.625M13.125 12C12.5037 12 12 12.5037 12 13.125M20.625 12C21.2463 12 21.75 12.5037 21.75 13.125V14.625C21.75 15.2463 21.2463 15.75 20.625 15.75M3.375 15.75H10.875M12 14.625V13.125M12 14.625C12 15.2463 11.4963 15.75 10.875 15.75M12 14.625C12 15.2463 12.5037 15.75 13.125 15.75M10.875 15.75C11.4963 15.75 12 16.2537 12 16.875M12 18.375V16.875M12 16.875C12 16.2537 12.5037 15.75 13.125 15.75M13.125 15.75H20.625",
    "arrow-path":
      "M16.0228 9.34841H21.0154V9.34663M2.98413 19.6444V14.6517M2.98413 14.6517L7.97677 14.6517M2.98413 14.6517L6.16502 17.8347C7.15555 18.8271 8.41261 19.58 9.86436 19.969C14.2654 21.1483 18.7892 18.5364 19.9685 14.1353M4.03073 9.86484C5.21 5.46374 9.73377 2.85194 14.1349 4.03121C15.5866 4.4202 16.8437 5.17312 17.8342 6.1655L21.0154 9.34663M21.0154 4.3558V9.34663",
    "pencil-square":
      "M16.8617 4.48667L18.5492 2.79917C19.2814 2.06694 20.4686 2.06694 21.2008 2.79917C21.9331 3.53141 21.9331 4.71859 21.2008 5.45083L10.5822 16.0695C10.0535 16.5981 9.40144 16.9868 8.68489 17.2002L6 18L6.79978 15.3151C7.01323 14.5986 7.40185 13.9465 7.93052 13.4178L16.8617 4.48667ZM16.8617 4.48667L19.5 7.12499M18 14V18.75C18 19.9926 16.9926 21 15.75 21H5.25C4.00736 21 3 19.9926 3 18.75V8.24999C3 7.00735 4.00736 5.99999 5.25 5.99999H10",
  };

  function reqIconSvg(name, cls = "", size = 16) {
    const d = ICON_PATHS[name] || ICON_PATHS["document-text"];
    const classAttr = cls ? ` class="${cls}"` : "";
    return `<svg${classAttr} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  }

  const iconMap = {
    medical: "heart",
    dental: "face-smile",
    scholarship: "academic-cap",
    education: "book-open",
    livelihood: "briefcase",
    skills: "wrench-screwdriver",
    legal: "scale",
    assistance: "hand-raised",
    other: "document-text",
  };

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  function formatStatus(status) {
    const map = {
      pending: "Pending",
      "under-review": "Under Review",
      "action-required": "Action Required",
      approved: "Approved",
      rejected: "Rejected",
      cancelled: "Cancelled",
    };
    return map[status] || status;
  }

  function showToast(msg, type = "success") {
    toast.textContent = msg;
    toast.className = `req-toast req-toast--${type}`;
    toast.style.display = "block";
    setTimeout(() => {
      toast.style.display = "none";
    }, 4000);
  }

  function showLoadingToast(msg) {
    
    if (!document.getElementById("req-toast-spin-style")) {
      const s = document.createElement("style");
      s.id = "req-toast-spin-style";
      s.textContent = `@keyframes req-spin{to{transform:rotate(360deg)}}`;
      document.head.appendChild(s);
    }
    toast.className = "req-toast req-toast--loading";
    toast.innerHTML = `
      <span style="display:inline-block;width:15px;height:15px;border:2px solid #93c5fd;
            border-top-color:#1d4ed8;border-radius:50%;vertical-align:middle;
            animation:req-spin 0.7s linear infinite;margin-right:8px;flex-shrink:0;"></span>
      <span>${msg}</span>`;
    toast.style.display = "flex";
    toast.style.alignItems = "center";
  }

  function dismissToast() {
    toast.style.display = "none";
    toast.innerHTML = "";
  }

  function formatFileSize(bytes) {
    if (!bytes) return "";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function fileIcon(mime) {
    if (!mime) return "document";
    if (mime.startsWith("image/")) return "photo";
    if (mime === "application/pdf") return "document";
    if (mime.includes("word")) return "document-text";
    if (mime.includes("spreadsheet") || mime.includes("excel"))
      return "table-cells";
    return "document";
  }

  



  const timelineConfig = {
    pending: [
      {
        dot: "dot-submitted",
        icon: "paper-airplane",
        label: "Request Submitted",
        isPending: false,
      },
      {
        dot: "dot-pending",
        icon: "clock",
        label: "Awaiting SK Review",
        isPending: true,
      },
    ],
    "under-review": [
      {
        dot: "dot-submitted",
        icon: "paper-airplane",
        label: "Request Submitted",
        isPending: false,
      },
      {
        dot: "dot-review",
        icon: "magnifying-glass",
        label: "Under SK Review",
        isPending: false,
      },
      {
        dot: "dot-pending",
        icon: "clock",
        label: "Awaiting Decision",
        isPending: true,
      },
    ],
    "action-required": [
      {
        dot: "dot-submitted",
        icon: "paper-airplane",
        label: "Request Submitted",
        isPending: false,
      },
      {
        dot: "dot-review",
        icon: "magnifying-glass",
        label: "Reviewed by SK",
        isPending: false,
      },
      {
        dot: "dot-pending",
        icon: "exclamation-triangle",
        label: "Action Required",
        isPending: true,
      },
    ],
    approved: [
      {
        dot: "dot-submitted",
        icon: "paper-airplane",
        label: "Request Submitted",
        isPending: false,
      },
      {
        dot: "dot-review",
        icon: "magnifying-glass",
        label: "Under SK Review",
        isPending: false,
      },
      {
        dot: "dot-approved",
        icon: "check-circle",
        label: "Request Approved",
        isPending: false,
      },
    ],
    rejected: [
      {
        dot: "dot-submitted",
        icon: "paper-airplane",
        label: "Request Submitted",
        isPending: false,
      },
      {
        dot: "dot-review",
        icon: "magnifying-glass",
        label: "Under SK Review",
        isPending: false,
      },
      {
        dot: "dot-rejected",
        icon: "x-circle",
        label: "Request Rejected",
        isPending: false,
      },
    ],
    cancelled: [
      {
        dot: "dot-submitted",
        icon: "paper-airplane",
        label: "Request Submitted",
        isPending: false,
      },
      {
        dot: "dot-rejected",
        icon: "no-symbol",
        label: "Request Cancelled",
        isPending: false,
      },
    ],
  };

  function buildTimeline(status, submittedDate, updatedDate) {
    const steps = timelineConfig[status] || timelineConfig["pending"];
    reqTimeline.innerHTML = "";

    steps.forEach((step, i) => {
      let dateStr = "";
      if (i === 0) dateStr = submittedDate;
      else if (i === steps.length - 1 && !step.isPending) dateStr = updatedDate;

      const item = document.createElement("div");
      item.className = "timeline-item";
      item.innerHTML = `
                <div class="timeline-dot ${step.dot}">${reqIconSvg(
                  step.icon,
                  "",
                  13
                )}</div>
                <div class="timeline-content">
                    <div class="timeline-label">${step.label}</div>
                    ${
                      dateStr
                        ? `<div class="timeline-date">${escapeHtml(
                            dateStr
                          )}</div>`
                        : `<div class="timeline-date" style="font-style:italic;opacity:.6;">Pending</div>`
                    }
                </div>
            `;
      reqTimeline.appendChild(item);
    });
  }

  



  const MAX_DOC_NAME = 40;

  function truncateName(name) {
    return name.length > MAX_DOC_NAME
      ? name.slice(0, MAX_DOC_NAME - 1) + "…"
      : name;
  }

  function renderDocumentsList(documents) {
    if (!documents || documents.length === 0) {
      detailDocsList.innerHTML =
        '<span style="color:var(--text-muted);font-size:13px;">No documents uploaded.</span>';
      return;
    }

    detailDocsList.innerHTML = documents
      .map((doc) => {
        const icon = fileIcon(doc.mime_type);
        const size = formatFileSize(doc.file_size);
        const fullName = doc.file_name || "";
        const name = escapeHtml(truncateName(fullName));
        const title = escapeHtml(fullName);
        const rawPath = doc.file_path || "";
        const basePath = String(rawPath || "").startsWith("sb-private:")
          ? window.SKONNECT_ASSETS.url(`/backend/routes/private_file.php?type=application_document&id=${encodeURIComponent(doc.id)}`)
          : window.SKONNECT_ASSETS.url(rawPath);
        const path = escapeHtml(basePath);
        const isPreviewable = doc.mime_type && (doc.mime_type.startsWith("image/") || doc.mime_type === "application/pdf");

        const previewBtn = (path && isPreviewable)
          ? `<button class="doc-preview-btn" data-path="${path}" data-name="${title}" data-type="${escapeHtml(doc.mime_type)}" title="Quick View">
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="width:14px;height:14px;"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.641 0-8.573-3.007-9.964-7.178Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/></svg>
             </button>`
          : "";

        const downloadLink = path
          ? `<a class="doc-link" href="${path}" download="${title}" title="Download ${title}">
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="width:16px;height:16px;">
                 <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
               </svg>
             </a>`
          : "";

        return `
          <div class="doc-item">
            <span class="doc-icon">${reqIconSvg(icon, "", 18)}</span>
            <div class="doc-info">
              <span class="doc-name" title="${title}">${name}</span>
              ${size ? `<span class="doc-size">${size}</span>` : ""}
            </div>
            ${previewBtn}
            ${downloadLink}
          </div>`;
      })
      .join("");
  }

  



  function renderNotesThread(notes) {
    if (!notes || notes.length === 0) {
      skNotesThread.innerHTML = "";
      return;
    }

    skNotesThread.innerHTML = notes
      .map((note) => {
        const officerName = escapeHtml(note.officer_name || "SK Officer");
        const noteText = escapeHtml(note.note || "");
        const rawNote = note.note || "";
        const createdAt = note.created_at
          ? new Date(note.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })
          : "—";

        let cardModifier = "";
        if (rawNote.startsWith("Request Approved")) {
          cardModifier = " sk-response-card--approved";
        } else if (rawNote.startsWith("Request Declined")) {
          cardModifier = " sk-response-card--rejected";
        }

        return `
                <div class="sk-response-card${cardModifier}">
                    <div class="sk-response-header">
                        <div class="sk-avatar">SK</div>
                        <div>
                            <strong>${officerName}</strong>
                            <span class="resp-date">${createdAt}</span>
                        </div>
                    </div>
                    <p class="sk-response-text">${noteText}</p>
                </div>
            `;
      })
      .join("");
  }

  function renderFulfillmentFile(filePath, applicationId) {
    if (!filePath) {
      fulfillmentBlock.style.display = "none";
      fulfillmentFileWrap.innerHTML = "";
      return;
    }

    const basePath = String(filePath || "").startsWith("sb-private:")
      ? window.SKONNECT_ASSETS.url(`/backend/routes/private_file.php?type=fulfillment&id=${encodeURIComponent(applicationId)}`)
      : window.SKONNECT_ASSETS.url(filePath);
    const fileName = filePath.split("/").pop();
    const ext = fileName.split(".").pop().toLowerCase();
    const isImage = ["jpg", "jpeg", "png", "gif", "webp"].includes(ext);
    const isPdf = ext === "pdf";
    const icon = isImage ? "photo" : isPdf ? "document" : "document";
    const isPreviewable = isImage || isPdf;

    const previewBtn = isPreviewable
      ? `<button class="doc-preview-btn" data-path="${escapeHtml(basePath)}" data-name="${escapeHtml(fileName)}" data-type="${isImage ? "image/" + ext : "application/pdf"}" title="Quick View">
           <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="width:14px;height:14px;"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.641 0-8.573-3.007-9.964-7.178Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/></svg>
         </button>`
      : "";

    fulfillmentFileWrap.innerHTML = `
      <div class="doc-item">
        <span class="doc-icon">${reqIconSvg(icon, "", 18)}</span>
        <div class="doc-info">
          <span class="doc-name" title="${escapeHtml(fileName)}">${escapeHtml(fileName)}</span>
          <span class="doc-size" style="color:var(--success,#16a34a);font-size:11px;">Sent by SK Officer</span>
        </div>
        ${previewBtn}
        <a class="doc-link" href="${escapeHtml(basePath)}" download="${escapeHtml(fileName)}" title="Download">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="width:16px;height:16px;">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
        </a>
      </div>`;

    fulfillmentBlock.style.display = "block";

    fulfillmentFileWrap.querySelectorAll(".doc-preview-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openFilePreview(btn.dataset.path, btn.dataset.name, btn.dataset.type);
      });
    });
  }

  function renderExistingDocs(documents) {
    if (!documents || documents.length === 0) {
      existingDocsList.innerHTML =
        '<span style="color:var(--text-muted);font-size:.85rem;">No documents on file.</span>';
      return;
    }

    existingDocsList.innerHTML = documents
      .map((doc) => {
        const icon = fileIcon(doc.mime_type);
        const size = formatFileSize(doc.file_size);
        const name = escapeHtml(doc.file_name);
        const id = doc.id;
        return `
          <label class="existing-doc-item">
            <input type="checkbox" class="existing-doc-checkbox existing-doc-check" value="${id}" checked>
            <span class="doc-icon">${reqIconSvg(icon, "", 18)}</span>
            <div class="existing-doc-info">
              <span class="existing-doc-name" title="${name}">${escapeHtml(truncateName(doc.file_name))}</span>
              ${size ? `<span class="existing-doc-size">${size}</span>` : ""}
            </div>
          </label>
        `;
      })
      .join("");
  }

  



  function renderNewFileList() {
    editFileList.innerHTML = "";
    newFiles.forEach((file, i) => {
      const li = document.createElement("li");
      li.className = "file-list-item";
      li.innerHTML = `
        <div class="file-list-icon">${reqIconSvg(
          fileIcon(file.type),
          "",
          15
        )}</div>
        <div class="file-list-info">
          <span class="file-list-name" title="${escapeHtml(file.name)}">${escapeHtml(truncateName(file.name))}</span>
          <span class="file-list-meta">${formatFileSize(file.size)}</span>
        </div>
        <span class="file-list-new-badge">New</span>
        <button type="button" class="file-remove-btn file-item-remove" data-index="${i}" aria-label="Remove file">&times;</button>
      `;
      editFileList.appendChild(li);
    });
  }

  editFileBrowseBtn?.addEventListener("click", () => editFileInput.click());

  editFileInput?.addEventListener("change", () => {
    Array.from(editFileInput.files).forEach((f) => {
      if (f.size > 5 * 1024 * 1024) {
        showToast(`"${f.name}" exceeds 5 MB and was skipped.`, "error");
        return;
      }
      newFiles.push(f);
    });
    editFileInput.value = "";
    renderNewFileList();
  });

  editFileDropZone?.addEventListener("dragover", (e) => {
    e.preventDefault();
    editFileDropZone.classList.add("dragover");
  });
  editFileDropZone?.addEventListener("dragleave", () =>
    editFileDropZone.classList.remove("dragover")
  );
  editFileDropZone?.addEventListener("drop", (e) => {
    e.preventDefault();
    editFileDropZone.classList.remove("dragover");
    Array.from(e.dataTransfer.files).forEach((f) => {
      if (f.size > 5 * 1024 * 1024) {
        showToast(`"${f.name}" exceeds 5 MB.`, "error");
        return;
      }
      newFiles.push(f);
    });
    renderNewFileList();
  });

  editFileList?.addEventListener("click", (e) => {
    const btn = e.target.closest(".file-item-remove");
    if (!btn) return;
    const idx = parseInt(btn.dataset.index, 10);
    newFiles.splice(idx, 1);
    renderNewFileList();
  });

  



  function renderFooterButtons(status) {
    modalFooter.innerHTML = "";

    const closeBtn = document.createElement("button");
    closeBtn.className = "btn-ghost-portal";
    closeBtn.id = "modal-close-btn";
    closeBtn.type = "button";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", closeModal);

    const cancellableStatuses = ["pending", "action-required"];

    if (status === "action-required") {
      if (!isEditMode) {
        const cancelBtn = document.createElement("button");
        cancelBtn.className = "btn-danger-portal";
        cancelBtn.type = "button";
        cancelBtn.textContent = "Cancel Request";
        cancelBtn.addEventListener("click", showCancelConfirm);

        const editBtn = document.createElement("button");
        editBtn.className = "btn-primary-portal";
        editBtn.type = "button";
        editBtn.innerHTML = "Edit Submission";
        editBtn.addEventListener("click", enterEditMode);

        modalFooter.appendChild(closeBtn);
        modalFooter.appendChild(cancelBtn);
        modalFooter.appendChild(editBtn);
      } else {
        const cancelEditBtn = document.createElement("button");
        cancelEditBtn.className = "btn-ghost-portal";
        cancelEditBtn.type = "button";
        cancelEditBtn.textContent = "Cancel Edit";
        cancelEditBtn.addEventListener("click", exitEditMode);

        const resubmitBtn = document.createElement("button");
        resubmitBtn.className = "btn-primary-portal";
        resubmitBtn.type = "button";
        resubmitBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" style="width:16px;height:16px;">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
                    </svg>&nbsp;
                <span> Resubmit Application</span>`;
        resubmitBtn.addEventListener("click", showResubmitConfirm);

        modalFooter.appendChild(cancelEditBtn);
        modalFooter.appendChild(resubmitBtn);
      }
    } else if (status === "pending") {
      const cancelBtn = document.createElement("button");
      cancelBtn.className = "btn-danger-portal";
      cancelBtn.type = "button";
      cancelBtn.textContent = "Cancel Request";
      cancelBtn.addEventListener("click", showCancelConfirm);

      modalFooter.appendChild(closeBtn);
      modalFooter.appendChild(cancelBtn);
    } else {
      modalFooter.appendChild(closeBtn);
    }
  }

  



  function enterEditMode() {
    isEditMode = true;
    newFiles = [];
    removedDocIds = [];

    const row = currentRow;
    editFullName.value = row.dataset.fullName || "";
    editContact.value = row.dataset.contact || "";
    editEmail.value = row.dataset.email || "";
    editAddress.value = row.dataset.address || "";
    editPurpose.value = row.dataset.purpose || "";

    let documents = [];
    try {
      documents = JSON.parse(row.dataset.documents || "[]");
    } catch (e) {}
    renderExistingDocs(documents);
    renderNewFileList();

    submissionReadView.style.display = "none";
    submissionEditView.style.display = "block";

    renderFooterButtons("action-required");
  }

  function exitEditMode() {
    isEditMode = false;
    newFiles = [];
    removedDocIds = [];
    editFileList.innerHTML = "";

    submissionEditView.style.display = "none";
    submissionReadView.style.display = "block";

    renderFooterButtons("action-required");
  }

  



  function showResubmitConfirm() {
    
    const errors = validateEditForm();
    if (errors.length > 0) return; 

    resubmitConfirmOverlay.style.display = "flex";
  }

  resubmitCancelBtn?.addEventListener("click", () => {
    resubmitConfirmOverlay.style.display = "none";
  });

  resubmitConfirmBtn?.addEventListener("click", () => {
    resubmitConfirmOverlay.style.display = "none";
    doResubmit();
  });

  function validateEditForm() {
    const errors = [];

    const clearErr = (id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = "";
    };
    const setErr = (id, msg) => {
      const el = document.getElementById(id);
      if (el) el.textContent = msg;
    };

    clearErr("edit-err-name");
    clearErr("edit-err-contact");
    clearErr("edit-err-email");
    clearErr("edit-err-address");

    if (!editFullName.value.trim()) {
      setErr("edit-err-name", "Full name is required.");
      errors.push("name");
    }
    if (!editContact.value.trim()) {
      setErr("edit-err-contact", "Contact number is required.");
      errors.push("contact");
    } else if (
      !/^(09|\+639)\d{9}$/.test(editContact.value.trim().replace(/\s/g, ""))
    ) {
      setErr(
        "edit-err-contact",
        "Enter a valid PH mobile number (e.g. 09XX XXX XXXX)."
      );
      errors.push("contact");
    }
    if (!editEmail.value.trim()) {
      setErr("edit-err-email", "Email address is required.");
      errors.push("email");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.value.trim())) {
      setErr("edit-err-email", "Enter a valid email address.");
      errors.push("email");
    }
    if (!editAddress.value.trim()) {
      setErr("edit-err-address", "Home address is required.");
      errors.push("address");
    }

    return errors;
  }

  async function doResubmit() {
    const row = currentRow;
    if (!row) return;

    const appId = row.dataset.id;

    
    removedDocIds = [];
    document.querySelectorAll(".existing-doc-check").forEach((cb) => {
      if (!cb.checked) removedDocIds.push(parseInt(cb.value, 10));
    });

    const formData = new FormData();
    formData.append("action", "reapply");
    formData.append("id", appId);
    formData.append("full_name", editFullName.value.trim());
    formData.append("contact", editContact.value.trim());
    formData.append("email", editEmail.value.trim());
    formData.append("address", editAddress.value.trim());
    formData.append("purpose", editPurpose.value.trim());
    formData.append("remove_docs", JSON.stringify(removedDocIds));

    newFiles.forEach((file) => formData.append("documents[]", file));

    
    resubmitConfirmBtn.disabled = true;
    resubmitConfirmBtn.textContent = "Submitting…";

    try {
      const resp = await fetch("../../backend/routes/service_requests.php", {
        method: "POST",
        body: formData,
      });
      const data = await resp.json();

      if (data.success) {
        showToast("✅ Application resubmitted successfully!", "success");
        closeModal();
        
        setTimeout(() => window.location.reload(), 1200);
      } else {
        const msg = Array.isArray(data.errors)
          ? data.errors.join(" ")
          : data.message || "Resubmission failed. Please try again.";
        showToast("❌ " + msg, "error");
      }
    } catch (err) {
      console.error("Resubmit error:", err);
      showToast("❌ Network error. Please try again.", "error");
    } finally {
      resubmitConfirmBtn.disabled = false;
      resubmitConfirmBtn.textContent = "Yes, Resubmit";
    }
  }

  



  const cancelConfirmOverlay = document.getElementById("cancel-confirm-overlay");
  const cancelConfirmBackBtn = document.getElementById("cancel-confirm-back-btn");
  const cancelConfirmProceedBtn = document.getElementById("cancel-confirm-proceed-btn");

  function showCancelConfirm() {
    cancelConfirmOverlay.style.display = "flex";
  }

  cancelConfirmBackBtn?.addEventListener("click", () => {
    cancelConfirmOverlay.style.display = "none";
  });

  cancelConfirmProceedBtn?.addEventListener("click", () => {
    cancelConfirmOverlay.style.display = "none";
    doCancel();
  });

  async function doCancel() {
    const row = currentRow;
    if (!row) return;

    cancelConfirmProceedBtn.disabled = true;
    cancelConfirmProceedBtn.textContent = "Cancelling…";
    showLoadingToast("Cancelling your request…");

    const formData = new FormData();
    formData.append("action", "cancel");
    formData.append("id", row.dataset.id);

    try {
      const resp = await fetch("../../backend/routes/service_requests.php", {
        method: "POST",
        body: formData,
      });
      const data = await resp.json();
      dismissToast();

      if (data.success) {
        showToast("✅ Request cancelled. A confirmation has been sent to your email.", "success");
        closeModal();
        setTimeout(() => window.location.reload(), 1800);
      } else {
        showToast("❌ " + (data.message || "Failed to cancel. Please try again."), "error");
      }
    } catch (err) {
      console.error("Cancel error:", err);
      dismissToast();
      showToast("❌ Network error. Please try again.", "error");
    } finally {
      cancelConfirmProceedBtn.disabled = false;
      cancelConfirmProceedBtn.textContent = "Yes, Cancel Request";
    }
  }

  



  const filePreviewOverlay = document.getElementById("req-file-preview-overlay");
  const filePreviewClose = document.getElementById("req-file-preview-close");
  const filePreviewName = document.getElementById("file-preview-name");
  const filePreviewBody = document.getElementById("file-preview-body");

  detailDocsList.addEventListener("click", (e) => {
    const btn = e.target.closest(".doc-preview-btn");
    if (!btn) return;
    e.preventDefault();
    openFilePreview(btn.dataset.path, btn.dataset.name, btn.dataset.type);
  });

  function openFilePreview(path, name, type) {
    filePreviewName.textContent = name;
    filePreviewBody.innerHTML = '<div class="req-file-preview-loading">Loading...</div>';
    filePreviewOverlay.style.display = "flex";

    setTimeout(() => {
      if (type && type.startsWith("image/")) {
        filePreviewBody.innerHTML = `<img src="${path}" alt="${escapeHtml(name)}" class="req-file-preview-image">`;
      } else if (type === "application/pdf") {
        filePreviewBody.innerHTML = `<iframe src="${path}" class="req-file-preview-pdf" frameborder="0"></iframe>`;
      } else {
        filePreviewBody.innerHTML = '<p class="req-file-preview-error">Preview not available for this file type.</p>';
      }
    }, 100);
  }

  function closeFilePreview() {
    filePreviewOverlay.style.display = "none";
    filePreviewBody.innerHTML = "";
  }

  filePreviewClose?.addEventListener("click", closeFilePreview);
  filePreviewOverlay?.addEventListener("click", (e) => {
    if (e.target === filePreviewOverlay) closeFilePreview();
  });

  



  function openModal(row) {
    currentRow = row;
    isEditMode = false;
    newFiles = [];
    removedDocIds = [];

    const service = row.dataset.service || "Service Request";
    const category = row.dataset.category || "";
    const status = row.dataset.status || "pending";
    const submitted = row.dataset.submitted || "—";
    const updated = row.dataset.updated || "—";
    const purpose = row.dataset.purpose || "";
    const fullName = row.dataset.fullName || "—";
    const contact = row.dataset.contact || "—";
    const email = row.dataset.email || "—";
    const address = row.dataset.address || "—";
    const docs = row.dataset.docs || "—";
    const fulfillmentFile = row.dataset.fulfillmentFile || "";
    const applicationId = row.dataset.id || "";

    let notes = [];
    try {
      notes = JSON.parse(row.dataset.notes || "[]");
    } catch (e) {}

    let documents = [];
    try {
      documents = JSON.parse(row.dataset.documents || "[]");
    } catch (e) {}

    
    modalTitle.textContent = service;
    modalIcon.innerHTML = reqIconSvg(iconMap[category] || "document-text", "", 22);

    
    stripStatus.innerHTML = `<span class="req-status-badge status-${status}">${formatStatus(
      status
    )}</span>`;
    stripSubmitted.textContent = submitted;
    stripUpdated.textContent = updated;
    stripDocs.textContent = docs;

    
    actionRequiredBanner.style.display =
      status === "action-required" ? "flex" : "none";

    
    submissionReadView.style.display = "block";
    submissionEditView.style.display = "none";

    detailFullName.textContent = fullName || "—";
    detailContact.textContent = contact || "—";
    detailEmail.textContent = email || "—";
    detailAddress.textContent = address || "—";
    detailPurpose.textContent = purpose || "(No description provided)";

    renderDocumentsList(documents);

    
    renderFulfillmentFile(fulfillmentFile, applicationId);

    
    buildTimeline(status, submitted, updated);

    
    if (notes && notes.length > 0) {
      skBlock.style.display = "block";
      noRespBlock.style.display = "none";
      renderNotesThread(notes);
    } else {
      skBlock.style.display = "none";
      noRespBlock.style.display = "block";
    }

    
    renderFooterButtons(status);

    modalOverlay.style.display = "flex";
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modalOverlay.style.display = "none";
    document.body.style.overflow = "";
    isEditMode = false;
    newFiles = [];
    removedDocIds = [];
    currentRow = null;

    
    submissionEditView.style.display = "none";
    submissionReadView.style.display = "block";
    editFileList.innerHTML = "";
  }

  
  document.querySelectorAll(".btn-view-req").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = btn.closest(".req-row");
      if (row) openModal(row);
    });
  });

  modalClose?.addEventListener("click", closeModal);
  modalOverlay?.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (filePreviewOverlay.style.display !== "none") {
        closeFilePreview();
        return;
      }
      if (cancelConfirmOverlay.style.display !== "none") {
        cancelConfirmOverlay.style.display = "none";
        return;
      }
      closeModal();
      resubmitConfirmOverlay.style.display = "none";
    }
  });

  



  const ROWS_PER_PAGE = 10;
  const pageNumbers = document.getElementById("page-numbers");
  const prevBtn = document.getElementById("prev-btn");
  const nextBtn = document.getElementById("next-btn");
  const pagination = pageNumbers?.closest(".pagination-section");
  let currentPage = 1;

  function applyPagination() {
    const visible = rows.filter((row) => row.dataset.filterVisible === "true");
    const total = Math.max(1, Math.ceil(visible.length / ROWS_PER_PAGE));
    currentPage = Math.min(currentPage, total);

    rows.forEach((row) => { row.style.display = "none"; });
    visible.forEach((row, i) => {
      const pageOfRow = Math.floor(i / ROWS_PER_PAGE) + 1;
      row.style.display = pageOfRow === currentPage ? "" : "none";
    });

    pageNumbers.innerHTML = "";
    const pageRange = window.SKONNECT_PAGINATION.getPageRange(currentPage, total);
    pageRange.forEach((page) => {
      if (page === "…") {
        const ellipsis = document.createElement("span");
        ellipsis.className = "pagination-ellipsis";
        ellipsis.textContent = page;
        pageNumbers.appendChild(ellipsis);
        return;
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "page-num" + (page === currentPage ? " active" : "");
      btn.textContent = page;
      if (page === currentPage) btn.setAttribute("aria-current", "page");
      btn.addEventListener("click", () => {
        currentPage = page;
        applyPagination();
      });
      pageNumbers.appendChild(btn);
    });

    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === total;
    if (pagination) pagination.style.display = total > 1 ? "" : "none";
  }

  prevBtn?.addEventListener("click", () => {
    if (currentPage > 1) currentPage--;
    applyPagination();
  });
  nextBtn?.addEventListener("click", () => {
    const total = Math.max(1, Math.ceil(
      rows.filter((row) => row.dataset.filterVisible === "true").length / ROWS_PER_PAGE,
    ));
    if (currentPage < total) currentPage++;
    applyPagination();
  });

  function filterAndPage() {
    filterRows();
    currentPage = 1;
    applyPagination();
  }

  searchInput.removeEventListener("input", filterRows);
  statusSelect.removeEventListener("change", filterRows);
  categorySelect.removeEventListener("change", filterRows);

  searchInput.addEventListener("input", filterAndPage);
  statusSelect.addEventListener("change", filterAndPage);
  categorySelect.addEventListener("change", filterAndPage);

  filterAndPage();
});