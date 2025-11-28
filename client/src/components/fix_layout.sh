#!/bin/bash

for file in Estimates.js Invoices.js; do
  # Add Layout import after other imports, before the CSS import
  sed -i.tmp "/import.*\.css';/i\\
import Layout from './Layout';
" "$file"
  
  # Wrap loading return statement
  sed -i.tmp '/if (loading) {/{
    n
    s|return (|return (\
      <Layout>|
  }' "$file"
  
  sed -i.tmp '/Loading.*\.\.\.<\/p>/{
    n
    s|</div>|</div>\
      </Layout>|
  }' "$file"
  
  # Wrap main return statement
  sed -i.tmp '/^  return ($/,/^  );$/ {
    /^  return ($/ {
      a\    <Layout>
    }
    /^  );$/ {
      i\    </Layout>
    }
  }' "$file"
  
  echo "Fixed $file"
done
