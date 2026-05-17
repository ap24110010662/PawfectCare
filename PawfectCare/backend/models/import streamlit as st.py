import streamlit as st
import pandas as pd

if "authenticated" not in st.session_state:
    st.session_state.authenticated = False

if "history" not in st.session_state:
    st.session_state.history = []

if "monthly_data" not in st.session_state:
    st.session_state.monthly_data = {
        "January": 2000,
        "February": 3500,
        "March": 1500
    }

if not st.session_state.authenticated:
    st.title("🔒 Security Access")
    user_password = st.text_input("Enter Password to Access", type="password")
    
    if st.button("Unlock System"):
        if user_password == "srm123":
            st.session_state.authenticated = True
            st.rerun()
        else:
            st.error("❌ Wrong password! Please try again.")
    st.stop()

st.title("📊 Advanced Expense Calculator")
st.markdown("Developed by: **Velampalli Prudhvi Sai Narasimha**")

main_balance = st.number_input("Step 1: Enter Total Budget for April", min_value=0.0, step=100.0)

st.divider()

col1, col2 = st.columns(2)
with col1:
    expense_amt = st.number_input("Step 2: Expense Amount", min_value=0.0)
with col2:
    expense_note = st.text_input("Step 3: Description", placeholder="e.g. Books")

if st.button("➕ Add Expense"):
    if expense_amt > 0 and expense_note:
        new_entry = {"Item": expense_note, "Cost": expense_amt}
        st.session_state.history.append(new_entry)
        st.success(f"Saved: {expense_note}")
    else:
        st.warning("Please enter both the amount and description!")

st.divider()
current_month_total = sum(item["Cost"] for item in st.session_state.history)
prev_month_total = st.session_state.monthly_data["March"]
balance_left = main_balance - current_month_total
difference = current_month_total - prev_month_total

stat1, stat2, stat3 = st.columns(3)
stat1.metric("Total Spent (April)", f"₹{current_month_total}")
stat2.metric("Remaining Balance", f"₹{balance_left}")

if current_month_total > prev_month_total:
    stat3.metric("Status", "Spending More", f"+₹{difference}", delta_color="inverse")
elif current_month_total < prev_month_total:
    stat3.metric("Status", "Spending Less", f"-₹{abs(difference)}", delta_color="normal")
else:
    stat3