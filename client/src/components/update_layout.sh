#!/bin/bash

# List of files to update (excluding Login.js)
FILES=("Claims.js" "Estimates.js" "Invoices.js" "NewEstimate.js" "NewInvoice.js" "NewClaim.js" "EstimateComparison.js" "TableView.js")

for file in "${FILES[@]}"; do
  if [ -f "$file" ]; then
    # Add Layout import after other imports
    if ! grep -q "import Layout from './Layout';" "$file"; then
      # Find the line with './[ComponentName].css' and add Layout import before it
      sed -i.bak "/import.*\.css';/i\\
import Layout from './Layout';
" "$file"
    fi
    
    echo "Updated $file with Layout import"
  fi
done

echo "All components updated!"
