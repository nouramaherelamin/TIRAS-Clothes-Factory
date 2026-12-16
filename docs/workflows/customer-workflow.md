# Customer Journey Workflow

```mermaid
flowchart TD
    A["Visitor Lands on Z7 Clothes Factory"] --> B{"Choose Path"}
    B -->|"Ready-to-Ship Stock"| C["Browse /shop (Filter by Category, Size, Color, Price, Stock)"]
    C --> D["Select Variant on /product/:id (Live Warehouse Stock)"]
    D --> E["Add to /cart (Enforces maxAvailable)"]
    E --> F["Sign In / Register & Complete /checkout"]
    F --> G["Backend Transaction Reserves Stock & Returns Z7-ORD-..."]
    G --> H["Track Live Progress on /orders & /track-order/:orderNumber"]

    B -->|"Custom OEM Production"| I["Open /custom-manufacturing"]
    I --> J["Submit Design Brief + Reference Images"]
    J --> K["Review Factory Quotation & Approve/Decline"]
    K --> L["Monitor Linked Production Order Progress"]
```
