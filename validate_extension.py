#!/usr/bin/env python3
# Extension Validator - Check for common issues

import json
import os
import re

def validate_manifest():
    """Validate the manifest.json file"""
    print("🔍 Validating manifest.json...")
    
    manifest_path = "c:/rudish/booking/CompromiseWatch/extension/manifest.json"
    
    try:
        with open(manifest_path, 'r') as f:
            manifest = json.load(f)
        
        print("✅ Manifest JSON is valid")
        
        # Check required fields
        required_fields = ['manifest_version', 'name', 'version']
        for field in required_fields:
            if field not in manifest:
                print(f"❌ Missing required field: {field}")
                return False
            else:
                print(f"✅ {field}: {manifest[field]}")
        
        # Check file references
        files_to_check = []
        
        if 'background' in manifest:
            files_to_check.append(manifest['background']['service_worker'])
        
        if 'action' in manifest and 'default_popup' in manifest['action']:
            files_to_check.append(manifest['action']['default_popup'])
        
        if 'content_scripts' in manifest:
            for script in manifest['content_scripts']:
                files_to_check.extend(script.get('js', []))
                files_to_check.extend(script.get('css', []))
        
        extension_root = "c:/rudish/booking/CompromiseWatch/extension/"
        for file_path in files_to_check:
            full_path = os.path.join(extension_root, file_path).replace('\\', '/')
            if os.path.exists(full_path):
                print(f"✅ File exists: {file_path}")
            else:
                print(f"❌ File missing: {file_path}")
                return False
        
        return True
        
    except json.JSONDecodeError as e:
        print(f"❌ Invalid JSON: {e}")
        return False
    except FileNotFoundError:
        print(f"❌ Manifest file not found")
        return False

def check_javascript_syntax():
    """Basic JavaScript syntax check"""
    print("\n🔍 Checking JavaScript syntax...")
    
    js_files = [
        "c:/rudish/booking/CompromiseWatch/extension/background.js",
        "c:/rudish/booking/CompromiseWatch/extension/content.js",
        "c:/rudish/booking/CompromiseWatch/extension/popup/popup.js"
    ]
    
    for js_file in js_files:
        if os.path.exists(js_file):
            print(f"Checking {os.path.basename(js_file)}...")
            
            with open(js_file, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Check for common syntax issues
            issues = []
            
            # Check for illegal return statements (return outside function)
            lines = content.split('\n')
            in_function = 0
            for i, line in enumerate(lines, 1):
                stripped = line.strip()
                
                # Track function scope
                if re.search(r'\bfunction\b|=>\s*{|{\s*$', line):
                    in_function += line.count('{')
                if '}' in line:
                    in_function -= line.count('}')
                
                # Check for return outside function
                if stripped.startswith('return ') and in_function <= 0:
                    issues.append(f"Line {i}: Illegal return statement outside function")
            
            # Check for unbalanced braces
            open_braces = content.count('{')
            close_braces = content.count('}')
            if open_braces != close_braces:
                issues.append(f"Unbalanced braces: {open_braces} opening, {close_braces} closing")
            
            # Check for unbalanced parentheses
            open_parens = content.count('(')
            close_parens = content.count(')')
            if open_parens != close_parens:
                issues.append(f"Unbalanced parentheses: {open_parens} opening, {close_parens} closing")
            
            if issues:
                print(f"❌ Issues found in {os.path.basename(js_file)}:")
                for issue in issues:
                    print(f"   {issue}")
            else:
                print(f"✅ {os.path.basename(js_file)} looks good")
        else:
            print(f"⚠️  File not found: {os.path.basename(js_file)}")

def main():
    print("=== CompromiseWatch Extension Validator ===\n")
    
    manifest_ok = validate_manifest()
    check_javascript_syntax()
    
    print(f"\n=== Validation Summary ===")
    if manifest_ok:
        print("✅ Extension validation completed")
        print("\n📝 Installation Instructions:")
        print("1. Open Chrome and go to chrome://extensions/")
        print("2. Enable 'Developer mode' (top right toggle)")
        print("3. Click 'Load unpacked'")
        print("4. Select the extension folder: C:/rudish/booking/CompromiseWatch/extension")
        print("5. The extension should now be installed and working")
        print("\n🔧 If you still get errors:")
        print("- Check the Chrome DevTools Console for detailed error messages")
        print("- Make sure the backend server is running on localhost:8000")
        print("- Try reloading the extension after fixing any issues")
    else:
        print("❌ Extension has validation errors - fix them before installing")

if __name__ == "__main__":
    main()