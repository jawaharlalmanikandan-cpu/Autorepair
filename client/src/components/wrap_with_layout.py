#!/usr/bin/env python3
import re

files = ["Claims.js", "Estimates.js", "Invoices.js", "NewEstimate.js", "NewInvoice.js", "NewClaim.js"]

for filename in files:
    with open(filename, 'r') as f:
        content = f.read()
    
    # Pattern to find: return ( followed by <div className="...-container">
    # Replace with: return (<Layout><div className="...-container">
    pattern = r'(return \(\s*<div className="[^"]*-container">)'
    replacement = r'return (\n    <Layout>\n      <div className="\g<2>">'
    
    # Better approach: just add Layout wrapper
    content = re.sub(
        r'return \(\s*\n\s*<div className="([^"]*-container)">',
        r'return (\n    <Layout>\n      <div className="\1">',
        content
    )
    
    # Close Layout tag before last }); or final );
    content = re.sub(
        r'(</div>\s*\n\s*\);\s*\n\s*}\s*\n\s*export default)',
        r'</div>\n    </Layout>\n  );\n}\n\nexport default',
        content
    )
    
    with open(filename, 'w') as f:
        f.write(content)
    
    print(f"Updated {filename}")

print("All files wrapped with Layout!")
